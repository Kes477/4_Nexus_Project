from rest_framework.permissions import BasePermission


class PermisoInventario(BasePermission):

    message = (
        'No tienes permisos para realizar esta operación.'
    )

    def has_permission(self, request, view):

        usuario = request.user

        if not usuario.is_authenticated or not usuario.is_active:
            return False

        accion = getattr(view, 'action', None)

        permisos = getattr(view, 'permisos_por_accion', {})

        if accion == 'metadata':
            return any(
                usuario.has_perms(codigos)
                for codigos in permisos.values()
            )

        requeridos = permisos.get(accion)

        if not requeridos:
            return False

        return usuario.has_perms(requeridos)
