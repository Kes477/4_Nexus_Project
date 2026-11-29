from rest_framework import serializers

from catalogo.models import Variante
from ubicaciones.models import Direccion

from .models import Alquiler


class AlquilerSerializer(serializers.ModelSerializer):
    "Lo que ve el cliente en 'Mi historial → Alquileres'."

    producto = serializers.CharField(source='variante.producto.nombre', read_only=True)
    sku = serializers.CharField(source='variante.sku', read_only=True)
    estado_texto = serializers.CharField(source='get_estado_display', read_only=True)
    dias = serializers.IntegerField(read_only=True)
    subtotal = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total = serializers.DecimalField(source='pedido.total_final', max_digits=12, decimal_places=2, read_only=True)
    pedido_estado = serializers.CharField(source='pedido.estado_pedido', read_only=True)
    direccion_texto = serializers.StringRelatedField(source='direccion', read_only=True)
    cargos = serializers.DecimalField(
        source='pedido_cargos.total_final', max_digits=12, decimal_places=2,
        read_only=True, allow_null=True,
    )
    cargos_estado = serializers.CharField(source='pedido_cargos.estado_pedido', read_only=True, allow_null=True)

    class Meta:
        model = Alquiler
        fields = [
            'id', 'producto', 'sku', 'fecha_inicio', 'fecha_fin', 'dias', 'precio_dia',
            'subtotal', 'total', 'estado', 'estado_texto', 'pedido', 'pedido_estado',
            'direccion_texto', 'fecha_entrega', 'fecha_devolucion',
            'pedido_cargos', 'cargos', 'cargos_estado', 'fecha_creacion',
        ]
        read_only_fields = fields


class FechasAlquilerSerializer(serializers.Serializer):
    "Datos comunes para cotizar y para alquilar."

    variante = serializers.PrimaryKeyRelatedField(queryset=Variante.objects.select_related('producto'))
    fecha_inicio = serializers.DateField()
    fecha_fin = serializers.DateField()


class CrearAlquilerSerializer(FechasAlquilerSerializer):
    # El queryset real se pone en __init__: solo direcciones de ESTE usuario
    direccion = serializers.PrimaryKeyRelatedField(queryset=Direccion.objects.none())

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        request = self.context.get('request')
        if request is not None:
            self.fields['direccion'].queryset = Direccion.objects.filter(usuario=request.user)