from rest_framework.permissions import BasePermission


class PermisoReportes(BasePermission):
    message = "No tienes permiso para acceder a los reportes."

    def has_permission(self, request, view):
        usuario = request.user

        if not usuario.is_authenticated or not usuario.is_active:
            return False

        if not usuario.has_perm("reportes.consultar_reportes"):
            return False

        formatos = request.query_params.getlist("formato")

        if any(formato in ("pdf", "csv") for formato in formatos):
            return usuario.has_perm("reportes.exportar_reportes")

        return True
