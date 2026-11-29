
from collections import Counter
from decimal import Decimal

from django.db.models import Exists, OuterRef

from alquileres.models import Alquiler
from reparaciones.models import OrdenServicio
from ventas.models import TransaccionPago

from .base import Reporte

CERO = Decimal('0.00')


def nombre_de(usuario):
    return usuario.get_full_name() or usuario.email


def suma(filas, clave):
    return sum((fila[clave] for fila in filas), CERO)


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


############################       REGISTRO       ############################

# OCP: un reporte nuevo se agrega aquí y aparece solo en la API y el frontend.
REPORTES = {
    reporte.clave: reporte
    for reporte in [ReporteVentas]
}
