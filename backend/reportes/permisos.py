from rest_framework.permissions import BasePermission

class EsAdministrador(BasePermission):
    "Solo el personal administrativo ve los reportes (dinero de toda la empresa)."
    message = 'Solo los administradores pueden ver los reportes.'

    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario and usuario.is_authenticated
            and (usuario.is_staff or usuario.groups.filter(name='Administrador').exists())
        )