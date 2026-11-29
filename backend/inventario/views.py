from .permisos import PermisoInventario
from .serializers import RegistroInventarioSerializer
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework import mixins

from . import servicios
from .models import Almacen, Inventario,MovimientoInventario, EstadoDron
from .serializers import (AjusteSerializer, AlmacenSerializer, EntradaSerializer, InventarioSerializer, MovimientoInventarioSerializer,EstadoDronSerializer,)

class AlmacenViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):
    http_method_names = ['get', 'post', 'patch', 'head', 'options']
    queryset = Almacen.objects.all()
    serializer_class = AlmacenSerializer
    permission_classes = [PermisoInventario]

    permisos_por_accion = {
        'list': ('inventario.view_almacen',),
        'retrieve': ('inventario.view_almacen',),
        'create': ('inventario.view_almacen', 'inventario.add_almacen'),
        'partial_update': ('inventario.view_almacen', 'inventario.change_almacen'),
    }

class InventarioViewSet(
    mixins.CreateModelMixin,
    viewsets.ReadOnlyModelViewSet
):
    def get_serializer_class(self):
        if self.action == 'create':
            return RegistroInventarioSerializer
        return InventarioSerializer

    @action(detail=False, methods=['get'])
    def variantes_disponibles(self, request):
        from catalogo.models import Producto, Variante

        variantes = Variante.objects.filter(
            producto__tipo_producto=Producto.Tipo.ARTICULO,
            producto__activo=True
        ).select_related('producto').order_by('sku')

        return Response([
            {
                'id': variante.id,
                'sku': variante.sku,
                'producto': variante.producto.nombre
            }
            for variante in variantes
        ])

    def perform_create(self, serializer):
        from django.db import IntegrityError, transaction

        try:
            with transaction.atomic():
                serializer.save(
                    cantidad_disponible=0,
                    cantidad_reservada=0
                )
        except IntegrityError:
            raise ValidationError(
                'No se pudo registrar la existencia. Verifica que no esté duplicada.'
            )

    queryset = Inventario.objects.select_related('almacen', 'variante__producto')
    serializer_class = InventarioSerializer
    permission_classes = [PermisoInventario]

    permisos_por_accion = {
        'list': ('inventario.view_inventario',),
        'retrieve': ('inventario.view_inventario',),
        'create': ('inventario.view_inventario', 'inventario.view_almacen', 'inventario.add_inventario'),
        'variantes_disponibles': ('inventario.view_inventario', 'inventario.add_inventario'),
        'entrada': ('inventario.view_inventario', 'inventario.registrar_entrada'),
        'ajuste': ('inventario.view_inventario', 'inventario.ajustar_inventario'),
    }
    filterset_fields = ['almacen', 'variante']
    search_fields = ['variante__sku', 'variante__producto__nombre']
    ordering_fields = ['cantidad_disponible', 'cantidad_reservada']

    @action(detail=True, methods=['post'])
    def entrada(self, request, pk=None):
        datos = EntradaSerializer(data=request.data)
        datos.is_valid(raise_exception=True)

        try:
            inventario = servicios.registrar_entrada(
                self.get_object(),
                datos.validated_data['cantidad'],
                request.user,
                datos.validated_data['motivo'],
            )
        except DjangoValidationError as error:
            raise ValidationError(error.messages)

        return Response(self.get_serializer(inventario).data)

    @action(detail=True, methods=['post'])
    def ajuste(self, request, pk=None):
        datos = AjusteSerializer(data=request.data)
        datos.is_valid(raise_exception=True)

        try:
            inventario = servicios.ajustar_inventario(
                self.get_object(),
                datos.validated_data['conteo_real'],
                request.user,
                datos.validated_data['motivo'],
            )
        except DjangoValidationError as error:
            raise ValidationError(error.messages)

        return Response(self.get_serializer(inventario).data)


class MovimientoInventarioViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MovimientoInventario.objects.select_related(
        'inventario__variante__producto', 'inventario__almacen', 'usuario'
    )
    serializer_class = MovimientoInventarioSerializer
    permission_classes = [PermisoInventario]

    permisos_por_accion = {
        'list': ('inventario.view_movimientoinventario',),
        'retrieve': ('inventario.view_movimientoinventario',),
    }
    filterset_fields = ['inventario', 'tipo', 'inventario__almacen']

class EstadoDronViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet
):

    queryset = EstadoDron.objects.select_related(
        'inventario__variante__producto__articulo'
    ).filter(
        inventario__variante__producto__articulo__isnull=False
    ).order_by('id')

    serializer_class = EstadoDronSerializer
    permission_classes = [PermisoInventario]

    permisos_por_accion = {
        'list': ('inventario.view_estadodron',),
        'retrieve': ('inventario.view_estadodron',),
        'partial_update': ('inventario.view_estadodron', 'inventario.change_estadodron'),
    }
    pagination_class = None

    http_method_names = ['get', 'patch', 'head', 'options']