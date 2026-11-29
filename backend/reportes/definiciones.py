
from collections import Counter
from decimal import Decimal

from django.conf import settings
from django.db.models import Count, Exists, OuterRef, Q
from django.utils import timezone

from alquileres.models import Alquiler
from inventario.models import EstadoDron, Inventario
from reparaciones.models import OrdenServicio
from ventas.models import TransaccionPago

from .base import Reporte

CERO = Decimal('0.00')


def nombre_de(usuario):
    return usuario.get_full_name() or usuario.email


def suma(filas, clave):
    return sum((fila[clave] for fila in filas), CERO)


def pago_aprobado(campo_pedido='pedido'):
    "Subconsulta: ¿el pedido indicado tiene un pago aprobado?"
    return Exists(TransaccionPago.objects.filter(
        pedido=OuterRef(campo_pedido), estado_pago=TransaccionPago.Estado.APROBADO,
    ))


def mas_frecuente(filas, clave):
    conteo = Counter(fila[clave] for fila in filas)
    if not conteo:
        return '—'
    valor, veces = conteo.most_common(1)[0]
    return f'{valor} ({veces})'


############################       VENTAS (ingresos)       ############################


class ReporteVentas(Reporte):
    
    clave = 'ventas'
    titulo = 'Reporte de ventas'
    descripcion = 'Pagos aprobados en el periodo: compras, alquileres y reparaciones.'
    columnas = [
        ('fecha', 'Fecha de pago'),
        ('pedido', 'Pedido'),
        ('cliente', 'Cliente'),
        ('tipo', 'Tipo'),
        ('forma_pago', 'Forma de pago'),
        ('subtotal', 'Subtotal'),
        ('descuento', 'Descuento'),
        ('envio', 'Envío'),
        ('isv', 'ISV'),
        ('total', 'Total'),
    ]

    def consulta(self):
        es_alquiler = Alquiler.objects.filter(pedido=OuterRef('pedido'))
        es_cargo = Alquiler.objects.filter(pedido_cargos=OuterRef('pedido'))
        es_reparacion = OrdenServicio.objects.filter(pedido=OuterRef('pedido'))
        return (TransaccionPago.objects
                .filter(estado_pago=TransaccionPago.Estado.APROBADO,
                        fecha_pago__date__range=(self.desde, self.hasta))
                .select_related('pedido__usuario')
                .annotate(es_alquiler=Exists(es_alquiler),
                          es_cargo=Exists(es_cargo),
                          es_reparacion=Exists(es_reparacion))
                .order_by('fecha_pago'))

    @staticmethod
    def tipo_de(pago):
        if pago.es_alquiler:
            return 'Alquiler'
        if pago.es_cargo:
            return 'Cargo de alquiler'
        if pago.es_reparacion:
            return 'Reparación'
        return 'Compra'

    def obtener_filas(self):
        for pago in self.consulta():
            pedido = pago.pedido
            yield {
                'fecha': pago.fecha_pago,
                'pedido': f'#{pedido.pk}',
                'cliente': nombre_de(pedido.usuario),
                'tipo': self.tipo_de(pago),
                'forma_pago': pago.get_forma_pago_display(),
                'subtotal': pedido.subtotal,
                'descuento': pedido.total_descuento,
                'envio': pedido.costo_envio,
                'isv': pedido.total_impuestos,
                'total': pedido.total_final,
            }

    def resumir(self, filas):
        total = suma(filas, 'total')
        promedio = (total / len(filas)).quantize(CERO) if filas else CERO
        por_tipo = Counter()
        for fila in filas:
            por_tipo[fila['tipo']] += fila['total']

        return [
            ('Pagos', len(filas)),
            ('Ingresos totales', total),
            ('ISV cobrado', suma(filas, 'isv')),
            ('Ticket promedio', promedio),
            *[(f'Ingresos ({tipo})', monto) for tipo, monto in sorted(por_tipo.items())],
        ]


############################       ALQUILERES       ############################


class ReporteAlquileres(Reporte):
    """
    Alquileres confirmados (pagados) que estuvieron activos en algún día del periodo.
    Los pendientes de pago y los cancelados no cuentan: nunca sacaron un dron.
    """
    clave = 'alquileres'
    titulo = 'Reporte de alquileres'
    descripcion = 'Alquileres pagados activos en el periodo, con sus cargos por retraso o daños.'
    columnas = [
        ('alquiler', 'Alquiler'),
        ('cliente', 'Cliente'),
        ('dron', 'Dron'),
        ('inicio', 'Desde'),
        ('fin', 'Hasta'),
        ('dias', 'Días'),
        ('estado', 'Estado'),
        ('precio_dia', 'Precio/día'),
        ('subtotal', 'Subtotal'),
        ('cargos', 'Cargos'),
    ]

    CONFIRMADOS = [Alquiler.Estado.RESERVADO, Alquiler.Estado.EN_CURSO, Alquiler.Estado.DEVUELTO]

    def obtener_filas(self):
        alquileres = (Alquiler.objects
                      .filter(estado__in=self.CONFIRMADOS,
                              fecha_inicio__lte=self.hasta, fecha_fin__gte=self.desde)
                      .select_related('cliente', 'variante__producto', 'pedido_cargos')
                      .order_by('fecha_inicio', 'pk'))
        hoy = timezone.localdate()
        for alquiler in alquileres:
            atrasado = alquiler.estado == Alquiler.Estado.EN_CURSO and alquiler.fecha_fin < hoy
            yield {
                'alquiler': f'#{alquiler.pk}',
                'cliente': nombre_de(alquiler.cliente),
                'dron': f'{alquiler.variante.producto.nombre} ({alquiler.variante.sku})',
                'inicio': alquiler.fecha_inicio,
                'fin': alquiler.fecha_fin,
                'dias': alquiler.dias,
                'estado': 'Atrasado' if atrasado else alquiler.get_estado_display(),
                'precio_dia': alquiler.precio_dia,
                'subtotal': alquiler.subtotal,
                'cargos': alquiler.pedido_cargos.subtotal if alquiler.pedido_cargos else CERO,
            }

    def resumir(self, filas):
        return [
            ('Alquileres', len(filas)),
            ('Días alquilados', sum(fila['dias'] for fila in filas)),
            ('Ingresos por alquiler', suma(filas, 'subtotal')),
            ('Cargos por retraso o daños', suma(filas, 'cargos')),
            ('Atrasados ahora', sum(1 for fila in filas if fila['estado'] == 'Atrasado')),
            ('Dron más alquilado', mas_frecuente(filas, 'dron')),
        ]


############################       INVENTARIO       ############################


class ReporteInventario(Reporte):
    """
    Foto de las existencias en este momento, por almacén y versión de dron.
    No depende de fechas (usa_fechas = False).
    """
    clave = 'inventario'
    titulo = 'Reporte de inventario'
    descripcion = 'Existencias actuales por almacén, con alertas de stock bajo.'
    usa_fechas = False
    columnas = [
        ('almacen', 'Almacén'),
        ('uso', 'Uso'),
        ('sku', 'SKU'),
        ('producto', 'Producto'),
        ('disponible', 'Disponible'),
        ('reservado', 'Reservado'),
        ('mantenimiento', 'En mantenimiento'),
        ('valor', 'Valor (precio de venta)'),
        ('alerta', 'Alerta'),
    ]

    @staticmethod
    def alerta_de(disponible):
        if disponible == 0:
            return 'Sin stock'
        if disponible <= getattr(settings, 'REPORTES_STOCK_BAJO', 3):
            return 'Stock bajo'
        return 'OK'

    def obtener_filas(self):
        inventarios = (Inventario.objects
                       .filter(almacen__activo=True)
                       .select_related('almacen', 'variante__producto')
                       .annotate(mantenimiento=Count(
                           'drones', filter=Q(drones__estado=EstadoDron.Estado.MANTENIMIENTO)))
                       .order_by('almacen__nombre', 'variante__sku'))
        for inv in inventarios:
            flota = inv.almacen.es_flota_alquiler
            yield {
                'almacen': inv.almacen.nombre,
                'uso': 'Alquiler' if flota else 'Venta',
                'sku': inv.variante.sku,
                'producto': inv.variante.producto.nombre,
                'disponible': inv.cantidad_disponible,
                'reservado': inv.cantidad_reservada,
                'mantenimiento': inv.mantenimiento,
                # La flota no se vende: su valor no suma como mercadería
                'valor': CERO if flota else inv.variante.precio * inv.cantidad_disponible,
                'alerta': self.alerta_de(inv.cantidad_disponible),
            }

    def resumir(self, filas):
        return [
            ('Registros', len(filas)),
            ('Unidades disponibles', sum(fila['disponible'] for fila in filas)),
            ('Unidades reservadas', sum(fila['reservado'] for fila in filas)),
            ('Valor para venta', suma(filas, 'valor')),
            ('Sin stock', sum(1 for fila in filas if fila['alerta'] == 'Sin stock')),
            ('Stock bajo', sum(1 for fila in filas if fila['alerta'] == 'Stock bajo')),
            ('Drones en mantenimiento', sum(fila['mantenimiento'] for fila in filas)),
        ]


############################       TALLER (reparaciones)       ############################


class ReporteTaller(Reporte):
    "Órdenes de reparación recibidas en el periodo: estado, tiempos y cobros."
    clave = 'taller'
    titulo = 'Reporte de taller'
    descripcion = 'Órdenes de reparación recibidas en el periodo.'
    columnas = [
        ('orden', 'Orden'),
        ('recepcion', 'Recibida'),
        ('cliente', 'Cliente'),
        ('equipo', 'Equipo'),
        ('tecnico', 'Técnico'),
        ('estado', 'Estado'),
        ('cierre', 'Cerrada'),
        ('dias', 'Días en taller'),
        ('costo', 'Costo'),
        ('pagado', 'Pagado'),
    ]

    def obtener_filas(self):
        ordenes = (OrdenServicio.objects
                   .filter(fecha_recepcion__date__range=(self.desde, self.hasta))
                   .select_related('equipo__cliente__usuario', 'tecnico__usuario')
                   .annotate(pagado=pago_aprobado())
                   .order_by('fecha_recepcion'))
        ahora = timezone.now()
        for orden in ordenes:
            fin = orden.fecha_cierre or ahora
            yield {
                'orden': f'#{orden.pk}',
                'recepcion': orden.fecha_recepcion,
                'cliente': nombre_de(orden.equipo.cliente.usuario),
                'equipo': f'{orden.equipo.marca} {orden.equipo.modelo}',
                'tecnico': nombre_de(orden.tecnico.usuario) if orden.tecnico else 'Sin asignar',
                'estado': orden.get_estado_display(),
                'estado_codigo': orden.estado,      # no es columna: lo usa el resumen
                'cierre': orden.fecha_cierre,
                'dias': (fin - orden.fecha_recepcion).days,
                'costo': orden.costo or CERO,
                'pagado': 'Sí' if orden.pagado else 'No',
            }

    def resumir(self, filas):
        Estado = OrdenServicio.Estado
        cerradas = [Estado.ENTREGADA, Estado.CANCELADA]
        entregadas = [fila for fila in filas if fila['estado_codigo'] == Estado.ENTREGADA]
        promedio = (round(sum(fila['dias'] for fila in entregadas) / len(entregadas), 1)
                    if entregadas else '—')
        cobrado = sum((fila['costo'] for fila in filas if fila['pagado'] == 'Sí'), CERO)
        por_cobrar = sum((fila['costo'] for fila in filas
                          if fila['pagado'] == 'No' and fila['estado_codigo'] != Estado.CANCELADA), CERO)
        return [
            ('Órdenes', len(filas)),
            ('Abiertas', sum(1 for fila in filas if fila['estado_codigo'] not in cerradas)),
            ('Entregadas', len(entregadas)),
            ('Canceladas', sum(1 for fila in filas if fila['estado_codigo'] == Estado.CANCELADA)),
            ('Días promedio (entregadas)', promedio),
            ('Cobrado', cobrado),
            ('Por cobrar', por_cobrar),
            ('Técnico con más órdenes', mas_frecuente(filas, 'tecnico')),
        ]


############################       REGISTRO       ############################

#  un reporte nuevo se agrega aquí y aparece solo en la API y el frontend.
REPORTES = {
    reporte.clave: reporte
    for reporte in [ReporteVentas, ReporteAlquileres, ReporteInventario, ReporteTaller]
}
