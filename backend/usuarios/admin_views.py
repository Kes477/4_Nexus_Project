import csv
from io import StringIO

from django.db.models import Q
from django.contrib.auth.models import Group
from django.db import transaction
from django.http import HttpResponse

from rest_framework import viewsets, generics, status
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.permissions import IsAdminUser, BasePermission
from rest_framework.response import Response

from .models import Usuario, SolicitudPiloto, Piloto
from .admin_serializers import UsuarioAdminSerializer
from .permisos import PuedeConsultarUsuarios
from .serializers import SolicitudPilotoSerializer
from .auditoria import construir_eventos_auditoria
from .exportadores import generar_pdf_auditoria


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


class PuedeConsultarSolicitudesPiloto(BasePermission):
    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario.is_authenticated
            and usuario.is_active
            and usuario.has_perm("usuarios.view_solicitudpiloto")
        )


class PuedeAprobarSolicitudesPiloto(PuedeConsultarSolicitudesPiloto):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.has_perm("usuarios.aprobar_solicitud_piloto")
        )


class SolicitudPilotoListAPIView(generics.ListAPIView):
    serializer_class = SolicitudPilotoSerializer
    permission_classes = [PuedeConsultarSolicitudesPiloto]

    def get_queryset(self):
        return SolicitudPiloto.objects.filter(revisada=False).order_by('-fecha_solicitud')


class AprobarSolicitudPilotoView(generics.UpdateAPIView):
    permission_classes = [PuedeAprobarSolicitudesPiloto]
    queryset = SolicitudPiloto.objects.all()

    def get_queryset(self):
        return SolicitudPiloto.objects.select_for_update()

    @transaction.atomic
    def update(self, request, *args, **kwargs):
        solicitud = self.get_object()

        if solicitud.revisada:
            return Response(
                {"detail": "Esta solicitud ya fue procesada."},
                status=status.HTTP_400_BAD_REQUEST
            )

        usuario = solicitud.usuario

        try:
            grupo_piloto = Group.objects.get(name='Piloto')
            usuario.groups.add(grupo_piloto)
        except Group.DoesNotExist:
            return Response(
                {"detail": "El rol 'Piloto' no existe en la base de datos."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        if not hasattr(usuario, 'perfil_piloto'):
            Piloto.objects.create(
                usuario=usuario,
                numero_licencia_aeronautica=solicitud.numero_licencia_aeronautica,
                tipo_certificacion=solicitud.tipo_certificacion
            )

        solicitud.revisada = True
        solicitud.save()

        return Response(
            {"detail": "Solicitud aprobada. El usuario ahora es Piloto."},
            status=status.HTTP_200_OK
        )


class PuedeConsultarHistorial(BasePermission):
    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario.is_authenticated
            and usuario.is_active
            and usuario.has_perm("usuarios.consultar_historial")
        )


class PuedeExportarHistorial(PuedeConsultarHistorial):
    def has_permission(self, request, view):
        return (
            super().has_permission(request, view)
            and request.user.has_perm("usuarios.exportar_historial")
        )


class AdminHistorialView(generics.GenericAPIView):
    permission_classes = [PuedeConsultarHistorial]

    def get(self, request, *args, **kwargs):
        filtro = request.query_params.get('estado', 'all')
        busqueda = request.query_params.get('busqueda', '')
        eventos = construir_eventos_auditoria(
            filtro_estado=filtro,
            busqueda=busqueda,
        )
        return Response(eventos, status=status.HTTP_200_OK)


class AdminHistorialExportarCSVView(generics.GenericAPIView):
    permission_classes = [PuedeExportarHistorial]

    def get(self, request, *args, **kwargs):
        filtro = request.query_params.get('estado', 'all')
        busqueda = request.query_params.get('busqueda', '')
        eventos = construir_eventos_auditoria(
            filtro_estado=filtro,
            busqueda=busqueda,
        )

        buffer = StringIO()
        writer = csv.writer(buffer)
        writer.writerow([
            'ID', 'Fecha', 'Módulo', 'Responsable', 'Acción',
            'Detalle', 'Estado', 'Severidad', 'IP', 'Duración', 'Alcance',
        ])
        for evento in eventos:
            writer.writerow([
                evento['id'],
                evento['date'],
                evento['targetModule'],
                evento['responsible'],
                evento['action'],
                evento['actionDetails'],
                evento['status'],
                evento['securityLevel'],
                evento['terminalIp'],
                evento['duration'],
                evento['affectedCount'],
            ])

        response = HttpResponse(buffer.getvalue(), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = 'attachment; filename="bitacora_auditoria.csv"'
        return response


class AdminHistorialExportarPDFView(generics.GenericAPIView):
    permission_classes = [PuedeExportarHistorial]

    def get(self, request, *args, **kwargs):
        filtro = request.query_params.get('estado', 'all')
        busqueda = request.query_params.get('busqueda', '')
        eventos = construir_eventos_auditoria(
            filtro_estado=filtro,
            busqueda=busqueda,
        )

        pdf_bytes = generar_pdf_auditoria(
            request.user,
            eventos,
            filtro=filtro,
            busqueda=busqueda,
        )

        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="bitacora_auditoria.pdf"'
        return response
