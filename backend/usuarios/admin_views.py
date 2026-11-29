from django.db.models import Q
from django.contrib.auth.models import Group
from django.db import transaction
from rest_framework import viewsets, generics, status
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .models import Usuario, SolicitudPiloto, Piloto
from .admin_serializers import UsuarioAdminSerializer
from .permisos import PuedeConsultarUsuarios
from .serializers import SolicitudPilotoSerializer


class UsuarioAdminViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = UsuarioAdminSerializer
    permission_classes = [PuedeConsultarUsuarios]
    filter_backends = [SearchFilter, OrderingFilter]
    search_fields = [
        "first_name", "last_name", "email", "no_identificacion",
    ]
    ordering_fields = [
        "id", "first_name", "last_name", "date_joined", "estado_cuenta",
    ]
    ordering = ["id"]

    def get_queryset(self):
        queryset = Usuario.objects.select_related(
            "perfil_empleado", "perfil_cliente", "perfil_tecnico",
            "perfil_piloto", "perfil_vendedor",
        ).prefetch_related("groups")
        estado = self.request.query_params.get("estado")
        rol = self.request.query_params.get("rol")
        tipo = self.request.query_params.get("tipo")
        if estado:
            queryset = queryset.filter(estado_cuenta=estado)
        if rol:
            queryset = queryset.filter(groups__name__iexact=rol)
        if tipo == "interno":
            queryset = queryset.filter(
                Q(perfil_empleado__isnull=False)
                | Q(groups__isnull=False)
                & ~Q(groups__name="Cliente")
            )
        elif tipo == "cliente":
            queryset = queryset.filter(groups__name="Cliente")
        return queryset.distinct()


class SolicitudPilotoListAPIView(generics.ListAPIView):
    serializer_class = SolicitudPilotoSerializer
    permission_classes = [IsAdminUser]  # Solo admins pueden ver esto

    def get_queryset(self):
        return SolicitudPiloto.objects.filter(revisada=False).order_by('-fecha_solicitud')
    

class AprobarSolicitudPilotoView(generics.UpdateAPIView):
    permission_classes = [IsAdminUser]
    queryset = SolicitudPiloto.objects.all()

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        solicitud = self.get_object()
        
        if solicitud.revisada:
            return Response(
                {"detail": "Esta solicitud ya fue procesada."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        usuario = solicitud.usuario

        # 1. Asignar el rol de Piloto
        try:
            grupo_piloto = Group.objects.get(name='Piloto')
            usuario.groups.add(grupo_piloto)
        except Group.DoesNotExist:
            return Response(
                {"detail": "El rol 'Piloto' no existe en la base de datos."}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        # 2. Crear el perfil de piloto si no lo tiene
        if not hasattr(usuario, 'perfil_piloto'):
            Piloto.objects.create(
                usuario=usuario,
                numero_licencia_aeronautica=solicitud.numero_licencia_aeronautica,
                tipo_certificacion=solicitud.tipo_certificacion
            )

        # 3. Marcar la solicitud como revisada
        solicitud.revisada = True
        solicitud.save()

        return Response(
            {"detail": "Solicitud aprobada. El usuario ahora es Piloto."}, 
            status=status.HTTP_200_OK
        )