from decimal import Decimal
from django.db import transaction
from rest_framework import serializers
from rest_framework.exceptions import PermissionDenied
from .models import (
    Articulo, AtributoVariante, Categoria, ImagenProducto,
    Producto, Variante, Resenia, Suscripcion, EspecificacionProducto
)

class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ['id', 'nombre', 'descripcion', 'categoria_padre']

class ImagenProductoSerializer(serializers.ModelSerializer):
    class Meta:
        model = ImagenProducto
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
    class Meta:
        model = Articulo
        fields = ['marca', 'modelo', 'peso_kg', 'dimensiones', 'tiempo_vuelo_max_min', 'alcance_max_km']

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
    imagenes = ImagenProductoSerializer(many=True, read_only=True)
    suscripcion = SuscripcionSerializer(read_only=True, allow_null=True)
    especificaciones = EspecificacionProductoSerializer(many=True, read_only=True)
    peso_kg = serializers.SerializerMethodField()

    class Meta:
        model = Producto
        fields = [
            'id', 'nombre', 'descripcion', 'categoria', 'tipo_producto',
            'marca', 'precio_desde', 'disponible', 'imagen_principal', 'imagenes',
            'suscripcion', 'especificaciones', 'es_destacado', 'peso_kg'
        ]

    def get_imagen_principal(self, obj):
        imagenes = list(obj.imagenes.all())
        for imagen in imagenes:
            if imagen.imagen_principal:
                return imagen.url_imagen
        return imagenes[0].url_imagen if imagenes else None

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

class PrecioVarianteSerializer(serializers.Serializer):
    precio = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal('0.01')
    )

    def validate(self, attrs):
        if set(self.initial_data.keys()) != {'precio'}:
            raise serializers.ValidationError(
                'Solo se permite modificar el precio.'
            )
        return attrs


class VarianteAdminSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(required=False)
    sku = serializers.CharField(max_length=50)
    atributos = AtributoVarianteSerializer(many=True, required=False)

    class Meta:
        model = Variante
        fields = ['id', 'sku', 'precio', 'atributos']

class ArticuloAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Articulo
        fields = ['marca', 'modelo', 'peso_kg', 'dimensiones', 'tiempo_vuelo_max_min', 'alcance_max_km']

class ProductoAdminSerializer(serializers.ModelSerializer):
    categoria_nombre = serializers.CharField(source='categoria.nombre', read_only=True)
    articulo = ArticuloAdminSerializer(required=False, allow_null=True)
    suscripcion = SuscripcionSerializer(required=False, allow_null=True)
    imagenes = ImagenProductoSerializer(many=True, required=False)
    especificaciones = EspecificacionProductoSerializer(many=True, required=False)
    variantes = VarianteAdminSerializer(many=True, required=False)

    class Meta:
        model = Producto
        fields = [
            'id', 'categoria', 'categoria_nombre', 'nombre', 'descripcion',
            'tipo_producto', 'activo', 'es_destacado', 'fecha_publicacion',
            'mostrar_en_landing', 'orden_landing', 'articulo', 'suscripcion',
            'imagenes', 'especificaciones', 'variantes'
        ]

    def validate_variantes(self, value):
        request = self.context.get('request')

        if self.instance is not None:
            actuales = {
                v.pk: v
                for v in self.instance.variantes.all()
            }

            ids = [
                v['id'] for v in value
                if v.get('id') is not None
            ]

            if len(ids) != len(set(ids)):
                raise serializers.ValidationError(
                    'Existen variantes duplicadas.'
                )

            if any(pk not in actuales for pk in ids):
                raise serializers.ValidationError(
                    'Una variante no pertenece al producto.'
                )

            for var in value:
                if 'sku' not in var or 'precio' not in var:
                    raise serializers.ValidationError(
                        'Cada variante requiere SKU y precio.'
                    )

            cambio_economico = (
                set(ids) != set(actuales)
                or len(value) != len(actuales)
                or any(
                    var.get('id') not in actuales
                    or var['precio'] != actuales[var['id']].precio
                    for var in value
                )
            )

            autorizado = (
                request is not None
                and request.user.has_perm(
                    'catalogo.change_precio_variante'
                )
            )

            if cambio_economico and not autorizado:
                raise PermissionDenied(
                    'No tienes permiso para modificar precios '
                    'ni agregar o retirar variantes.'
                )

        elif any(v.get('id') is not None for v in value):
            raise serializers.ValidationError(
                'Un producto nuevo no admite variantes existentes.'
            )

        skus_vistos = set()
        for var in value:
            sku = var.get('sku', '').strip()
            var_id = var.get('id')
            if sku in skus_vistos:
                raise serializers.ValidationError(f'El SKU "{sku}" está repetido.')
            skus_vistos.add(sku)
            qs = Variante.objects.filter(sku=sku)
            if var_id:
                qs = qs.exclude(id=var_id)
            elif self.instance:
                qs = qs.exclude(producto=self.instance)
            if qs.exists():
                raise serializers.ValidationError(f'Ya existe otra variante con el SKU "{sku}".')
        return value

    def _guardar_relaciones(self, producto, articulo_data, suscripcion_data, imagenes_data, especificaciones_data, variantes_data):
        if producto.tipo_producto == Producto.Tipo.ARTICULO:
            Suscripcion.objects.filter(producto=producto).delete()
            if articulo_data is not None:
                Articulo.objects.update_or_create(producto=producto, defaults=articulo_data)
        elif producto.tipo_producto == Producto.Tipo.SUSCRIPCION:
            Articulo.objects.filter(producto=producto).delete()
            if suscripcion_data is not None:
                Suscripcion.objects.update_or_create(producto=producto, defaults=suscripcion_data)
        else:
            Articulo.objects.filter(producto=producto).delete()
            Suscripcion.objects.filter(producto=producto).delete()

        if imagenes_data is not None:
            producto.imagenes.all().delete()
            for idx, img in enumerate(imagenes_data):
                img_copy = dict(img)
                img_copy.pop('id', None)
                img_copy.setdefault('orden', idx)
                ImagenProducto.objects.create(producto=producto, **img_copy)

        if especificaciones_data is not None:
            producto.especificaciones.all().delete()
            for esp in especificaciones_data:
                EspecificacionProducto.objects.create(producto=producto, **esp)

        if variantes_data is not None:
            ids_enviados = [v.get('id') for v in variantes_data if v.get('id')]
            producto.variantes.exclude(id__in=ids_enviados).delete()
            for var in variantes_data:
                var_copy = dict(var)
                var_id = var_copy.pop('id', None)
                atributos_data = var_copy.pop('atributos', [])
                if var_id and Variante.objects.filter(id=var_id, producto=producto).exists():
                    variante = Variante.objects.get(id=var_id, producto=producto)
                    variante.sku = var_copy['sku']
                    variante.precio = var_copy['precio']
                    variante.save()
                else:
                    variante = Variante.objects.create(producto=producto, **var_copy)
                variante.atributos.all().delete()
                for attr in atributos_data:
                    AtributoVariante.objects.create(variante=variante, **attr)

    @transaction.atomic
    def create(self, validated_data):
        articulo_data = validated_data.pop('articulo', None)
        suscripcion_data = validated_data.pop('suscripcion', None)
        imagenes_data = validated_data.pop('imagenes', [])
        especificaciones_data = validated_data.pop('especificaciones', [])
        variantes_data = validated_data.pop('variantes', [])

        producto = Producto.objects.create(**validated_data)
        self._guardar_relaciones(producto, articulo_data, suscripcion_data, imagenes_data, especificaciones_data, variantes_data)
        return producto

    @transaction.atomic
    def update(self, instance, validated_data):
        instance = Producto.objects.select_for_update().get(
            pk=instance.pk
        )

        if 'variantes' in validated_data:
            self.instance = instance
            self.validate_variantes(validated_data['variantes'])

        articulo_data = validated_data.pop('articulo', None)
        suscripcion_data = validated_data.pop('suscripcion', None)
        imagenes_data = validated_data.pop('imagenes', None)
        especificaciones_data = validated_data.pop('especificaciones', None)
        variantes_data = validated_data.pop('variantes', None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        self._guardar_relaciones(instance, articulo_data, suscripcion_data, imagenes_data, especificaciones_data, variantes_data)
        return instance