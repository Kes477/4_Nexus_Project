from .permisos import PermisoCatalogo
import os
import uuid
from django.core.files.storage import default_storage
from django.db.models import Min, Exists, OuterRef, Count, Q
from rest_framework import permissions, viewsets, mixins, status
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from inventario.models import Inventario
from django.db import transaction
from django.shortcuts import get_object_or_404
from .models import Categoria, Producto, Resenia, Variante
from .serializers import (
    CategoriaSerializer, ProductoDetalleSerializer,
    ProductoListaSerializer, ReseniaSerializer,
    ProductoAdminSerializer, PrecioVarianteSerializer
)

LANDING_DEFAULT_LIMIT = 10

class CategoriaViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = (
        Categoria.objects
        .annotate(
            total_productos=Count('productos'),
            productos_activos=Count('productos', filter=Q(productos__activo=True)),
        )
        .exclude(total_productos__gt=0, productos_activos=0)
    )
    serializer_class = CategoriaSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

class CategoriaAdminViewSet(viewsets.ModelViewSet):
    queryset = Categoria.objects.all()
    serializer_class = CategoriaSerializer
    permission_classes = [PermisoCatalogo]

class ProductoViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    filterset_fields = ['categoria', 'tipo_producto']
    search_fields = ['nombre', 'descripcion', 'articulo__marca', 'articulo__modelo']
    ordering_fields = ['precio_desde', 'fecha_publicacion', 'nombre']

    def get_queryset(self):
        hay_stock = Inventario.objects.filter(
            variante__producto = OuterRef('pk'),
            cantidad_disponible__gt = 0,
            almacen__activo = True,
            almacen__es_flota_alquiler = False,
        )
        qs = (
            Producto.objects.filter(activo=True)
            .select_related('categoria', 'articulo', 'suscripcion')
            .prefetch_related('imagenes', 'variantes__atributos', 'variantes__inventarios', 'especificaciones')
            .annotate(precio_desde=Min('variantes__precio'), disponible=Exists(hay_stock))
        )
        if self.action == 'landing':
            qs = qs.filter(mostrar_en_landing=True).order_by('orden_landing', '-fecha_publicacion')
        return qs

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProductoDetalleSerializer
        return ProductoListaSerializer

    @action(detail=False, methods=['get'])
    def landing(self, request):
        try:
            limit = int(request.query_params.get('limit', LANDING_DEFAULT_LIMIT))
        except (TypeError, ValueError):
            limit = LANDING_DEFAULT_LIMIT

        qs = self.get_queryset()
        articulos = list(qs.filter(tipo_producto=Producto.Tipo.ARTICULO)[:limit])
        suscripciones = list(qs.filter(tipo_producto=Producto.Tipo.SUSCRIPCION)[:limit])

        data = self.get_serializer(articulos + suscripciones, many=True).data
        return Response(data)

class ProductoAdminViewSet(viewsets.ModelViewSet):
    queryset = (
        Producto.objects.all()
        .select_related('categoria', 'articulo', 'suscripcion')
        .prefetch_related('imagenes', 'variantes__atributos', 'especificaciones')
    )
    serializer_class = ProductoAdminSerializer
    permission_classes = [PermisoCatalogo]
    filterset_fields = ['categoria', 'tipo_producto', 'activo']
    search_fields = ['nombre', 'descripcion', 'articulo__marca', 'articulo__modelo', 'variantes__sku']

    @action(
        detail=True,
        methods=['patch'],
        url_path=r'variantes/(?P<variante_id>[0-9]+)/precio',
        url_name='precio-variante'
    )
    @transaction.atomic
    def actualizar_precio(self, request, pk=None, variante_id=None):
        producto = get_object_or_404(
            Producto.objects.select_for_update(),
            pk=pk
        )

        variante = get_object_or_404(
            Variante.objects.select_for_update(),
            pk=variante_id,
            producto=producto
        )

        serializer = PrecioVarianteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        variante.precio = serializer.validated_data['precio']
        variante.save(update_fields=['precio'])

        return Response({
            'id': variante.pk,
            'producto': producto.pk,
            'precio': str(variante.precio)
        })

    @action(detail=False, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def subir_imagen(self, request):
        archivo = request.FILES.get('imagen')
        if not archivo:
            return Response({'error': 'No se recibió ninguna imagen.'}, status=status.HTTP_400_BAD_REQUEST)

        tipo_producto = request.data.get('tipo_producto', Producto.Tipo.ARTICULO)
        carpeta = 'img_servicios' if tipo_producto == Producto.Tipo.SERVICIO else 'img_drones'

        ext = os.path.splitext(archivo.name)[1].lower() or '.png'
        nombre_archivo = f'{carpeta}/{uuid.uuid4().hex}{ext}'
        ruta_guardada = default_storage.save(nombre_archivo, archivo)
        url = default_storage.url(ruta_guardada)

        if not url.startswith('http://') and not url.startswith('https://'):
            url = request.build_absolute_uri(url)

        return Response({'url_imagen': url}, status=status.HTTP_201_CREATED)

class ReseniaViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Resenia.objects.all()
    serializer_class = ReseniaSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(cliente=self.request.user)