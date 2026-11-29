from decimal import Decimal

from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from ventas.views import ejecutar

from .models import Alquiler
from .serializers import AlquilerSerializer, CrearAlquilerSerializer, FechasAlquilerSerializer
from .servicios import cotizar_alquiler, crear_alquiler


class AlquilerViewSet(mixins.ListModelMixin,
                      mixins.RetrieveModelMixin,
                      viewsets.GenericViewSet):
    """
    GET  /api/alquileres/                → mis alquileres (historial)
    GET  /api/alquileres/<id>/           → detalle
    POST /api/alquileres/                → alquilar (crea el pedido para pagar)
    GET  /api/alquileres/cotizar/?...    → precio y unidades libres, sin crear nada
    """
    serializer_class = AlquilerSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ['estado']

    def get_queryset(self):
        return (Alquiler.objects
                .filter(cliente=self.request.user)   # otro cliente → 404
                .select_related('variante__producto', 'pedido', 'pedido_cargos',
                                'direccion__ubicacion__padre__padre'))

    def create(self, request):
        serializer = CrearAlquilerSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        datos = serializer.validated_data

        alquiler = ejecutar(
            crear_alquiler, request.user, datos['variante'],
            datos['fecha_inicio'], datos['fecha_fin'], datos['direccion'],
        )
        alquiler = self.get_queryset().get(pk=alquiler.pk)
        return Response(AlquilerSerializer(alquiler).data, status=status.HTTP_201_CREATED)

    # Público (como el catálogo): sin login se puede ver el precio.
    # authentication_classes=[] evita un 401 si el navegador manda un token vencido.
    @action(detail=False, methods=['get'], permission_classes=[permissions.AllowAny],
            authentication_classes=[])
    def cotizar(self, request):
        serializer = FechasAlquilerSerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        datos = serializer.validated_data

        cotizacion = ejecutar(cotizar_alquiler, datos['variante'], datos['fecha_inicio'], datos['fecha_fin'])
        return Response({
            campo: str(valor) if isinstance(valor, Decimal) else valor
            for campo, valor in cotizacion.items()
        })