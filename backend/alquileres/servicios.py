"""
MÓDULO: ALQUILERES
ARCHIVO: servicios.py

Reglas del alquiler de drones (capa de servicios).

- La FLOTA son las unidades físicas (inventario.EstadoDron) que están
  en un almacén marcado como "flota de alquiler".
- La DISPONIBILIDAD depende de las fechas:
      unidades de la flota alquileres que se cruzan con esas fechas.
- El cobro es un Pedido normal (ventas), así que se paga con las mismas
  estrategias (Strategy) y genera la misma factura.
"""
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from catalogo.models import Variante
from inventario.models import EstadoDron
from inventario.servicios import confirmar_salida, registrar_entrada, reservar_stock
from ventas.models import Pedido
from ventas.servicios import calcular_montos, crear_pedido_con_precio

from .models import Alquiler, TarifaAlquiler


# ============================================================
# CONSULTAS
# ============================================================

def tarifa_de(variante):
    
    tarifa = TarifaAlquiler.objects.filter(variante=variante, activa=True).first()
    if tarifa is None:
        raise ValidationError('Este dron no está disponible para alquiler.')
    return tarifa


def unidades_de_flota(variante):
    
    return (EstadoDron.objects
            .filter(
                inventario__variante=variante,
                inventario__almacen__es_flota_alquiler=True,
                inventario__almacen__activo=True,
            )
            .exclude(estado=EstadoDron.Estado.MANTENIMIENTO))


def alquileres_que_ocupan(variante, inicio, fin):
    
    hoy = timezone.localdate()
    se_cruza = Q(fecha_inicio__lte=fin, fecha_fin__gte=inicio)
    atrasado = Q(estado=Alquiler.Estado.EN_CURSO, fecha_fin__lt=hoy)
    return (Alquiler.objects
            .filter(variante=variante, estado__in=Alquiler.OCUPAN_UNIDAD)
            .filter(se_cruza | atrasado))


def unidades_libres(variante, inicio, fin):
    ocupadas = alquileres_que_ocupan(variante, inicio, fin).count()
    return max(0, unidades_de_flota(variante).count() - ocupadas)


def tiene_cargos_pendientes(usuario):
    "True si debe retraso o daños de un alquiler anterior."
    return Alquiler.objects.filter(
        cliente=usuario,
        pedido_cargos__estado_pedido=Pedido.Estado.PENDIENTE,
    ).exists()


def _validar_fechas(inicio, fin):
    if inicio < timezone.localdate():
        raise ValidationError('La fecha de inicio no puede estar en el pasado.')
    if fin < inicio:
        raise ValidationError('La fecha de devolución debe ser igual o posterior a la de inicio.')
    dias = (fin - inicio).days + 1
    if dias > settings.ALQUILER_DIAS_MAXIMOS:
        raise ValidationError(f'El alquiler no puede durar más de {settings.ALQUILER_DIAS_MAXIMOS} días.')
    return dias


def cotizar_alquiler(variante, inicio, fin):
    """
    Lo que costaría el alquiler, sin crear nada (para el checkout).
    Usa la misma fórmula de totales que una compra (calcular_montos).
    """
    dias = _validar_fechas(inicio, fin)
    tarifa = tarifa_de(variante)
    subtotal = tarifa.precio_dia * dias
    return {
        'dias': dias,
        'precio_dia': tarifa.precio_dia,
        'unidades_libres': unidades_libres(variante, inicio, fin),
        **calcular_montos(subtotal, envio=settings.VENTAS_COSTO_ENVIO),
    }


# ============================================================
# CREAR (el cliente alquila)
# ============================================================

@transaction.atomic
def crear_alquiler(cliente, variante, inicio, fin, direccion):
    """
    Crea el alquiler PENDIENTE y su Pedido. Al pagarse el pedido pasa a RESERVADO
    (lo hace el receptor de la señal pedido_pagado).
    """
    dias = _validar_fechas(inicio, fin)

    if direccion is None or direccion.usuario_id != cliente.id:
        raise ValidationError('Elige una dirección de entrega válida.')

    if tiene_cargos_pendientes(cliente):
        raise ValidationError('Tienes cargos de un alquiler anterior sin pagar. Págalos en Mis pedidos.')

    tarifa = tarifa_de(variante)

    # Bloquea las unidades de la flota de este dron: si dos clientes intentan
    # llevarse la última a la vez, el segundo espera y luego ve que ya no hay.
    list(unidades_de_flota(variante).select_for_update())

    if unidades_libres(variante, inicio, fin) < 1:
        raise ValidationError('No hay drones libres en esas fechas. Prueba con otras.')

    pedido = crear_pedido_con_precio(
        cliente, variante, tarifa.precio_dia,
        cantidad=dias, direccion=direccion, envio=settings.VENTAS_COSTO_ENVIO,
    )

    alquiler = Alquiler(
        cliente=cliente,
        variante=variante,
        direccion=direccion,
        fecha_inicio=inicio,
        fecha_fin=fin,
        precio_dia=tarifa.precio_dia,
        pedido=pedido,
    )
    alquiler.full_clean()
    alquiler.save()
    return alquiler


# ============================================================
# ENTREGA Y DEVOLUCIÓN (las hace el admin)
# ============================================================

SKU_CARGO = 'CARGO-ALQUILER'


@transaction.atomic
def entregar_alquiler(alquiler, usuario=None):
    """
    RESERVADO → EN_CURSO.
    Asigna una unidad DISPONIBLE de la flota, la marca ALQUILADO y registra
    la salida en el inventario (queda en el kardex).
    """
    alquiler = Alquiler.objects.select_for_update().get(pk=alquiler.pk)

    if alquiler.estado != Alquiler.Estado.RESERVADO:
        raise ValidationError('Solo se entregan alquileres reservados (ya pagados).')
    if timezone.localdate() < alquiler.fecha_inicio:
        raise ValidationError(f'Este alquiler empieza el {alquiler.fecha_inicio:%d/%m/%Y}; aún no se puede entregar.')

    unidad = (unidades_de_flota(alquiler.variante)
              .filter(estado=EstadoDron.Estado.DISPONIBLE)
              .select_for_update(of=('self',))
              .first())
    if unidad is None:
        raise ValidationError('No hay una unidad disponible en la flota para entregar.')

    motivo = f'Entrega del alquiler #{alquiler.pk}'
    reservar_stock(unidad.inventario, 1, usuario=usuario, motivo=motivo)
    confirmar_salida(unidad.inventario, 1, usuario=usuario, motivo=motivo)

    unidad.estado = EstadoDron.Estado.ALQUILADO
    unidad.save(update_fields=['estado'])

    alquiler.unidad = unidad
    alquiler.estado = Alquiler.Estado.EN_CURSO
    alquiler.fecha_entrega = timezone.now()
    alquiler.save(update_fields=['unidad', 'estado', 'fecha_entrega'])
    return alquiler


def dias_de_retraso(alquiler, fecha=None):
    "Días después de fecha_fin (0 si se devuelve a tiempo)."
    fecha = fecha or timezone.localdate()
    return max(0, (fecha - alquiler.fecha_fin).days)


@transaction.atomic
def recibir_alquiler(alquiler, usuario=None, cargo_danos=Decimal('0'), con_danos=False, observaciones=''):
    """
    EN_CURSO → DEVUELTO.
    - La unidad vuelve al almacén: DISPONIBLE, o EN_MANTENIMIENTO si tiene daños.
    - Si llegó tarde o con daños, se crea un pedido de cargos que el cliente paga
      en "Mis pedidos" / "Mi historial" (y mientras no lo pague, no puede alquilar otra vez).
    """
    alquiler = Alquiler.objects.select_for_update().get(pk=alquiler.pk)

    if alquiler.estado != Alquiler.Estado.EN_CURSO:
        raise ValidationError('Solo se reciben alquileres en curso.')

    cargo_danos = Decimal(cargo_danos or 0)
    if cargo_danos < 0:
        raise ValidationError('El cargo por daños no puede ser negativo.')
    if cargo_danos > 0 and not con_danos:
        raise ValidationError('Si cobras daños, marca el dron como dañado.')

    retraso = dias_de_retraso(alquiler)
    cargo_retraso = alquiler.precio_dia * retraso
    total_cargos = cargo_retraso + cargo_danos

    notas = [observaciones.strip()] if observaciones.strip() else []
    if retraso:
        notas.append(f'Retraso: {retraso} día(s) × L {alquiler.precio_dia} = L {cargo_retraso}')
    if cargo_danos:
        notas.append(f'Daños: L {cargo_danos}')

    if total_cargos > 0:
        variante_cargo = Variante.objects.select_related('producto').get(sku=SKU_CARGO)
        alquiler.pedido_cargos = crear_pedido_con_precio(alquiler.cliente, variante_cargo, total_cargos)

    unidad = alquiler.unidad
    registrar_entrada(unidad.inventario, 1, usuario=usuario, motivo=f'Devolución del alquiler #{alquiler.pk}')
    unidad.estado = EstadoDron.Estado.MANTENIMIENTO if con_danos else EstadoDron.Estado.DISPONIBLE
    unidad.save(update_fields=['estado'])

    alquiler.estado = Alquiler.Estado.DEVUELTO
    alquiler.fecha_devolucion = timezone.now()
    if notas:
        alquiler.observaciones = '\n'.join(filter(None, [alquiler.observaciones, *notas]))
    alquiler.save(update_fields=['estado', 'fecha_devolucion', 'pedido_cargos', 'observaciones'])
    return alquiler
