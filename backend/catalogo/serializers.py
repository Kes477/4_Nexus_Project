from rest_framework import serializers
from .models import (
    Articulo, AtributoVariante, Categoria, ImagenArticulo,
    Producto, Variante, Resenia, Suscripcion, EspecificacionProducto
)

class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'descripcion', 'categoria_padre']

class ImagenArticuloSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagenArticulo
        fields = ['id', 'url_imagen', 'imagen_principal', 'orden']

class AtributoVarianteSerializer(serializers.ModelSerializer):
    class Meta:
        model = AtributoVariante
        fields = ['nombre_atributo', 'valor_atributo']

class VarianteSerializer(serializers.ModelSerializer):
    atributos = AtributoVarianteSerializer(many=True, read_only=True)
    disponible = serializers.SerializerMethodField()
    precio_alquiler_dia = serializers.SerializerMethodField()

    class Meta:
        model = Variante
        fields = ['id', 'sku', 'precio', 'disponible', 'precio_alquiler_dia', 'atributos']

    def get_disponible(self, obj):
        "Hay stock de VENTA (almacenes activos que no son la flota de alquiler)."
        return any(
            inv.cantidad_disponible > 0 and inv.almacen.activo and not inv.almacen.es_flota_alquiler
            for inv in obj.inventarios.all()
        )

    def get_precio_alquiler_dia(self, obj):
        "Precio por día si la variante se alquila; None si no."
        tarifa = getattr(obj, 'tarifa_alquiler', None)
        return str(tarifa.precio_dia) if tarifa is not None and tarifa.activa else None

class ArticulosSerializer(serializers.ModelSerializer):
    imagenes = ImagenArticuloSerializer(many=True, read_only=True)

    class Meta:
        model = Articulo
        fields = ['marca', 'modelo', 'peso_kg', 'dimensiones', 'tiempo_vuelo_max_min', 'alcance_max_km', 'imagenes']

class SuscripcionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Suscripcion
        fields = ['periodo_facturacion_dias', 'cantidad_mantenimientos_incluidos', 'nivel_cobertura', 'renovacion_automatica']

class EspecificacionProductoSerializer(serializers.ModelSerializer):
    class Meta:
        model = EspecificacionProducto
        fields = ['clave_espec', 'valor_espec']

class ProductoListaSerializer(serializers.ModelSerializer):
    categoria = serializers.StringRelatedField()
    marca = serializers.CharField(source='articulo.marca', read_only=True, default=None)
    precio_desde = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    disponible = serializers.BooleanField(read_only=True)
    imagen_principal = serializers.SerializerMethodField()
    suscripcion = SuscripcionSerializer(read_only=True, allow_null=True)
    especificaciones = EspecificacionProductoSerializer(many=True, read_only=True)
    peso_kg = serializers.SerializerMethodField()

    class Meta:
        model = Producto
        fields = [
            'id', 'nombre', 'descripcion', 'categoria', 'tipo_producto',
            'marca', 'precio_desde', 'disponible', 'imagen_principal',
            'suscripcion', 'especificaciones', 'es_destacado', 'peso_kg'
        ]

    def get_imagen_principal(self, obj):
        articulo = getattr(obj, 'articulo', None)
        if articulo is None:
            return None
        for imagen in articulo.imagenes.all():
            if imagen.imagen_principal:
                return imagen.url_imagen
        return None

    def get_peso_kg(self, obj):
        articulo = getattr(obj, 'articulo', None)
        if articulo and articulo.peso_kg is not None:
            return str(articulo.peso_kg)
        return None

class ProductoDetalleSerializer(ProductoListaSerializer):
    articulo = ArticulosSerializer(read_only=True, allow_null=True)
    variantes = VarianteSerializer(many=True, read_only=True)

    class Meta(ProductoListaSerializer.Meta):
        fields = ProductoListaSerializer.Meta.fields + ['fecha_publicacion', 'articulo', 'variantes']

class ReseniaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resenia
        fields = ['id', 'producto', 'mision', 'cliente', 'calificacion', 'titulo', 'comentario', 'fecha_resenia', 'compra_verificada']
        read_only_fields = ['id', 'cliente', 'fecha_resenia', 'compra_verificada']

    def validate(self, attrs):
        request = self.context.get('request')
        producto = attrs.get('producto')
        mision = attrs.get('mision')

        if producto and producto.tipo_producto == Producto.Tipo.SERVICIO and mision is None:
            raise serializers.ValidationError({
                'mision': 'Debes indicar la misión asociada para calificar un servicio.'
            })

        if request and request.user and mision:
            if Resenia.objects.filter(cliente=request.user, mision=mision).exists():
                raise serializers.ValidationError({'mision': 'Ya has calificado esta misión anteriormente.'})

        return attrs