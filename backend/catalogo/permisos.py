from rest_framework.permissions import BasePermission


class PermisoCatalogo(BasePermission):

    message = "No tienes permisos para realizar esta operaci\u00f3n."

    def has_permission(self, request, view):
        usuario = request.user

        if not usuario.is_authenticated or not usuario.is_active:
            return False

        modelo = view.queryset.model._meta.model_name

        if modelo not in ("categoria", "producto"):
            return False

        consultar = f"catalogo.view_{modelo}"
        crear = f"catalogo.add_{modelo}"
        editar = f"catalogo.change_{modelo}"
        eliminar = f"catalogo.delete_{modelo}"

        accion = getattr(view, "action", None)

        reglas = {
            "list": (consultar,),
            "retrieve": (consultar,),
            "create": (consultar, crear),
            "update": (consultar, editar),
            "partial_update": (consultar, editar),
            "destroy": (consultar, eliminar),
        }

        if accion == "actualizar_precio" and modelo == "producto":
            return usuario.has_perms((
                "catalogo.view_producto",
                "catalogo.change_precio_variante",
            ))

        if accion == "metadata":
            return usuario.has_perm(consultar)

        if accion == "subir_imagen" and modelo == "producto":
            return (
                usuario.has_perm(consultar)
                and (
                    usuario.has_perm(crear)
                    or usuario.has_perm(editar)
                )
            )

        requeridos = reglas.get(accion)

        if not requeridos:
            return False

        return usuario.has_perms(requeridos)
