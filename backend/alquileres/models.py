from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import F, Q


class TarifaAlquiler(models.Model):
    "Precio por día de una variante. Sin tarifa activa, esa variante no se alquila."

    variante = models.OneToOneField(
        'catalogo.Variante', on_delete=models.CASCADE, related_name='tarifa_alquiler'
    )
    precio_dia = models.DecimalField(max_digits=12, decimal_places=2)
    activa = models.BooleanField(default=True)

    class Meta:
        verbose_name = 'tarifa de alquiler'
        verbose_name_plural = 'tarifas de alquiler'
        constraints = [
            models.CheckConstraint(condition=Q(precio_dia__gt=0), name='tarifa_precio_positivo'),
        ]

    def clean(self):
        if self.variante_id and self.variante.producto.tipo_producto != 'ARTICULO':
            raise ValidationError('Solo se alquilan artículos físicos (drones).')

    def __str__(self):
        return f'{self.variante} – L {self.precio_dia}/día'


class Alquiler(models.Model):

    class Estado(models.TextChoices):
        PENDIENTE = 'PENDIENTE', 'Pendiente de pago'
        RESERVADO = 'RESERVADO', 'Reservado'
        EN_CURSO = 'EN_CURSO', 'En curso'
        DEVUELTO = 'DEVUELTO', 'Devuelto'
        CANCELADO = 'CANCELADO', 'Cancelado'

    # Los que ocupan una unidad de la flota en sus fechas
    OCUPAN_UNIDAD = [Estado.PENDIENTE, Estado.RESERVADO, Estado.EN_CURSO]

    cliente = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name='alquileres'
    )
    variante = models.ForeignKey(
        'catalogo.Variante', on_delete=models.PROTECT, related_name='alquileres'
    )
    # El dron físico; se asigna al entregarlo
    unidad = models.ForeignKey(
        'inventario.EstadoDron', on_delete=models.PROTECT,
        null=True, blank=True, related_name='alquileres',
    )
    direccion = models.ForeignKey(
        'ubicaciones.Direccion', on_delete=models.PROTECT, related_name='alquileres'
    )
    fecha_inicio = models.DateField()
    fecha_fin = models.DateField()
    precio_dia = models.DecimalField(max_digits=12, decimal_places=2)   # congelado al reservar
    estado = models.CharField(max_length=20, choices=Estado.choices, default=Estado.PENDIENTE)

    pedido = models.OneToOneField(
        'ventas.Pedido', on_delete=models.PROTECT, related_name='alquiler'
    )
    # Retraso o daños, si los hay
    pedido_cargos = models.OneToOneField(
        'ventas.Pedido', on_delete=models.PROTECT,
        null=True, blank=True, related_name='alquiler_cargos',
    )

    fecha_entrega = models.DateTimeField(null=True, blank=True)
    fecha_devolucion = models.DateTimeField(null=True, blank=True)
    observaciones = models.TextField(blank=True)
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    class Meta:
        permissions = [
            ("entregar_alquiler", "Puede entregar alquileres"),
            ("recibir_alquiler", "Puede recibir alquileres"),
        ]
        verbose_name = 'alquiler'
        verbose_name_plural = 'alquileres'
        ordering = ['-fecha_inicio']
        indexes = [
            # La consulta de disponibilidad filtra por estas columnas
            models.Index(fields=['variante', 'estado', 'fecha_inicio', 'fecha_fin']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(fecha_fin__gte=F('fecha_inicio')), name='alquiler_fechas_validas'
            ),
            models.CheckConstraint(condition=Q(precio_dia__gt=0), name='alquiler_precio_positivo'),
            models.CheckConstraint(
                condition=Q(estado__in=['PENDIENTE', 'RESERVADO', 'EN_CURSO', 'DEVUELTO', 'CANCELADO']),
                name='alquiler_estado_valido',
            ),
            # Si ya se entregó, tiene que saberse QUÉ dron se llevó
            models.CheckConstraint(
                condition=~Q(estado__in=['EN_CURSO', 'DEVUELTO']) | Q(unidad__isnull=False),
                name='alquiler_entregado_con_unidad',
            ),
        ]

    @property
    def dias(self):
        "Del 5 al 8 son 4 días (se cuentan los dos extremos)."
        return (self.fecha_fin - self.fecha_inicio).days + 1

    @property
    def subtotal(self):
        return self.precio_dia * self.dias

    def clean(self):
        if self.direccion_id and self.cliente_id and self.direccion.usuario_id != self.cliente_id:
            raise ValidationError('La dirección de entrega debe ser del cliente.')
        if self.unidad_id and self.unidad.inventario.variante_id != self.variante_id:
            raise ValidationError('La unidad asignada no corresponde al dron alquilado.')

    def __str__(self):
        return f'Alquiler #{self.pk} – {self.variante} ({self.fecha_inicio} → {self.fecha_fin})'
