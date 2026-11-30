from rest_framework import serializers, viewsets
from rest_framework.permissions import BasePermission
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend

from .models import Pedido


class PermisoConsultaAdministrativa(BasePermission):
    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario.is_authenticated
            and usuario.is_active
            and usuario.has_perm("ventas.view_pedido")
        )


class PedidoAdminSerializer(serializers.ModelSerializer):
    cliente_id = serializers.IntegerField(
        source="usuario.pk", read_only=True
    )
    cliente_nombre = serializers.CharField(
        source="usuario.get_full_name", read_only=True
    )
    cliente_email = serializers.EmailField(
        source="usuario.email", read_only=True
    )

    class Meta:
        model = Pedido
        fields = ['id', 'fecha_pedido', 'estado_pedido', 'subtotal', 'total_descuento', 'costo_envio', 'total_impuestos', 'total_final', 'cliente_id', 'cliente_nombre', 'cliente_email']
        read_only_fields = fields


class PedidoAdminViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PedidoAdminSerializer
    permission_classes = [PermisoConsultaAdministrativa]
    queryset = Pedido.objects.select_related("usuario").all()

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = ["estado_pedido"]

    search_fields = [
        "=usuario__email",
        "usuario__first_name",
        "usuario__last_name",
    ]

    ordering_fields = ["id", "fecha_pedido", "estado_pedido"]
    ordering = ["-fecha_pedido", "-id"]
