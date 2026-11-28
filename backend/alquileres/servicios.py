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

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from inventario.models import EstadoDron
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
