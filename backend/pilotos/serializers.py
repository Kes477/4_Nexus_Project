from rest_framework import serializers
from .models import Mision


CATEGORIAS_TECNICAS = (
    'reparac', 'reparaci', 'mantenim', 'tecnico', 'técnico',
    'diagnost', 'soldadur', 'calibraci', 'repuesto',
)

TIPOS_TECNICOS = {'TECNICO', 'REPARACION', 'MANTENIMIENTO'}
TIPOS_VUELO = {'DRON', 'PILOTO', 'VUELO', 'AEREO'}


def es_producto_de_vuelo(producto):
    if producto is None:
        return True

    tipo = str(
        getattr(producto, 'tipo_servicio', '')
        or getattr(producto, 'tipoServicio', '')
    ).upper()

    if tipo in TIPOS_TECNICOS:
        return False
    if tipo in TIPOS_VUELO:
        return True

    es_dron = getattr(producto, 'es_servicio_dron', None)
    if es_dron is not None:
        return bool(es_dron)

    texto = ' '.join([
        str(getattr(producto, 'nombre', '') or ''),
        str(getattr(producto, 'descripcion', '') or ''),
        str(getattr(producto, 'categoria', '') or ''),
    ]).lower()

    if any(kw in texto for kw in CATEGORIAS_TECNICAS):
        return False

    return True


class MisionSerializer(serializers.ModelSerializer):
    piloto_nombre = serializers.SerializerMethodField()
    piloto_email = serializers.SerializerMethodField()
    piloto_telefono = serializers.SerializerMethodField()
    piloto_licencia = serializers.SerializerMethodField()
    piloto_horas_vuelo = serializers.SerializerMethodField()
    piloto_certificacion = serializers.SerializerMethodField()
    esta_calificada = serializers.SerializerMethodField()
    precio = serializers.SerializerMethodField()

    class Meta:
        model = Mision
        fields = '__all__'
        read_only_fields = [
            'id', 'piloto', 'estado',
            'fecha_creacion', 'fecha_cierre',
            'cliente_nombre', 'cliente_email',
        ]

    def validate(self, attrs):
        if self.instance is not None:
            if (
                'tipo_mision' in attrs
                and attrs['tipo_mision'] != self.instance.tipo_mision
            ):
                raise serializers.ValidationError({
                    'tipo_mision': 'No se puede cambiar el tipo de una mision existente.'
                })
        return attrs

    def _get_piloto_usuario(self, obj):
        try:
            if not obj.piloto:
                return None
            return getattr(obj.piloto, 'usuario', None)
        except Exception:
            return None

    def get_piloto_nombre(self, obj):
        usuario = self._get_piloto_usuario(obj)
        if not usuario:
            return None
        nombre = f'{usuario.first_name} {usuario.last_name}'.strip()
        return nombre if nombre else usuario.email

    def get_piloto_email(self, obj):
        usuario = self._get_piloto_usuario(obj)
        return usuario.email if usuario else None

    def get_piloto_telefono(self, obj):
        usuario = self._get_piloto_usuario(obj)
        return getattr(usuario, 'telefono', '') if usuario else ''

    def get_piloto_licencia(self, obj):
        try:
            return obj.piloto.numero_licencia_aeronautica or '' if obj.piloto else ''
        except Exception:
            return ''

    def get_piloto_horas_vuelo(self, obj):
        try:
            return float(obj.piloto.horas_vuelo_acumuladas or 0) if obj.piloto else 0
        except Exception:
            return 0

    def get_piloto_certificacion(self, obj):
        try:
            return obj.piloto.tipo_certificacion or '' if obj.piloto else ''
        except Exception:
            return ''

    def get_esta_calificada(self, obj):
        try:
            request = self.context.get('request')
            if request and request.user.is_authenticated:
                return obj.resenias.filter(cliente=request.user).exists()
        except (AttributeError, LookupError):
            return False
        return False

    def get_precio(self, obj):
        try:
            if obj.producto:
                variante = obj.producto.variantes.first()
                if variante:
                    return float(variante.precio)
                if hasattr(obj.producto, 'precio_desde') and obj.producto.precio_desde:
                    return float(obj.producto.precio_desde)
        except (AttributeError, LookupError, ValueError, TypeError):
            return None
        return None

    def validate_producto(self, producto):
        if producto is not None and not es_producto_de_vuelo(producto):
            raise serializers.ValidationError(
                'El producto seleccionado no es un servicio de vuelo con dron. '
                'Los servicios técnicos se gestionan por otro canal.'
            )
        return producto


class CambiarEstadoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(choices=Mision.Estado.choices)


class HistorialMisionSerializer(serializers.ModelSerializer):
    calificacion = serializers.SerializerMethodField()
    comentario = serializers.SerializerMethodField()
    cliente = serializers.CharField(source='cliente_nombre', read_only=True)
    tipo_servicio = serializers.CharField(source='categoria', read_only=True)
    duracion = serializers.SerializerMethodField()

    class Meta:
        model = Mision
        fields = [
            'id',
            'fecha_programada',
            'cliente',
            'tipo_servicio',
            'duracion',
            'calificacion',
            'comentario'
        ]

    def _get_resenia_correspondiente(self, obj):
        if hasattr(obj, '_resenia_cache'):
            return obj._resenia_cache
        resenias = list(obj.resenias.all())
        resultado = max(resenias, key=lambda r: r.fecha_resenia) if resenias else None
        obj._resenia_cache = resultado
        return resultado

    def get_calificacion(self, obj):
        resenia = self._get_resenia_correspondiente(obj)
        if resenia is None:
            return None
        try:
            valor = float(resenia.calificacion)
        except (TypeError, ValueError):
            return None
        return valor if valor > 0 else None

    def get_comentario(self, obj):
        resenia = self._get_resenia_correspondiente(obj)
        return resenia.comentario if resenia else None

    def get_duracion(self, obj):
        if obj.fecha_cierre and obj.fecha_creacion:
            diferencia = obj.fecha_cierre - obj.fecha_creacion
            return round(diferencia.total_seconds() / 3600, 1)
        return None
