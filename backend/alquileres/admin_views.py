from rest_framework import serializers, viewsets
from rest_framework.permissions import BasePermission
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend

from .models import Alquiler
from .servicios import entregar_alquiler, recibir_alquiler
from ventas.views import ejecutar
from decimal import Decimal
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied


class PermisoConsultaAdministrativa(BasePermission):
    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario.is_authenticated
            and usuario.is_active
            and usuario.has_perm("alquileres.view_alquiler")
        )


class AlquilerAdminSerializer(serializers.ModelSerializer):
    cliente_id = serializers.IntegerField(
        source="cliente.pk", read_only=True
    )
    cliente_nombre = serializers.CharField(
        source="cliente.get_full_name", read_only=True
    )
    cliente_email = serializers.EmailField(
        source="cliente.email", read_only=True
    )

    class Meta:
        model = Alquiler
        fields = ['id', 'fecha_inicio', 'fecha_fin', 'precio_dia', 'estado', 'pedido', 'pedido_cargos', 'fecha_entrega', 'fecha_devolucion', 'fecha_creacion', 'cliente_id', 'cliente_nombre', 'cliente_email']
        read_only_fields = fields


class RecibirAlquilerSerializer(serializers.Serializer):
    con_danos = serializers.BooleanField(default=False)
    cargo_danos = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=Decimal("0"),
        default=Decimal("0")
    )
    observaciones = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
        default=""
    )

    def validate(self, datos):
        if datos["cargo_danos"] > 0 and not datos["con_danos"]:
            raise serializers.ValidationError(
                "Debe indicar que el equipo tiene danos."
            )

        if datos["con_danos"] and not datos["observaciones"].strip():
            raise serializers.ValidationError(
                "Debe describir los danos del equipo."
            )

        return datos


class AlquilerAdminViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AlquilerAdminSerializer
    permission_classes = [PermisoConsultaAdministrativa]
    queryset = Alquiler.objects.select_related("cliente").all()

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter,
    ]

    filterset_fields = ["estado"]

    search_fields = [
        "=cliente__email",
        "cliente__first_name",
        "cliente__last_name",
    ]

    ordering_fields = ["id", "fecha_creacion", "estado"]
    ordering = ["-fecha_creacion", "-id"]

    @action(detail=True, methods=["post"])
    def entregar(self, request, pk=None):
        if not request.user.has_perm("alquileres.entregar_alquiler"):
            raise PermissionDenied(
                "No tiene permiso para entregar alquileres."
            )

        alquiler = self.get_object()

        alquiler = ejecutar(
            entregar_alquiler,
            alquiler,
            usuario=request.user
        )

        return Response(self.get_serializer(alquiler).data)

    @action(detail=True, methods=["post"])
    def recibir(self, request, pk=None):
        if not request.user.has_perm("alquileres.recibir_alquiler"):
            raise PermissionDenied(
                "No tiene permiso para recibir alquileres."
            )

        alquiler = self.get_object()

        serializer = RecibirAlquilerSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        alquiler = ejecutar(
            recibir_alquiler,
            alquiler,
            usuario=request.user,
            **serializer.validated_data
        )

        return Response(self.get_serializer(alquiler).data)
