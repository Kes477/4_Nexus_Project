from django.contrib.auth.models import Permission


PERMISOS_DELEGABLES = frozenset({

    "inventario.view_almacen",
    "inventario.add_almacen",
    "inventario.change_almacen",

    "inventario.view_inventario",
    "inventario.add_inventario",
    "inventario.registrar_entrada",
    "inventario.ajustar_inventario",

    "inventario.view_movimientoinventario",

    "inventario.view_estadodron",
    "inventario.change_estadodron",


    "reparaciones.view_ordenservicio",
    "reparaciones.add_ordenservicio",
    "reparaciones.change_ordenservicio",

})


def codigo_permiso(permiso):

    return (
        f"{permiso.content_type.app_label}."
        f"{permiso.codename}"
    )


def obtener_permisos_delegables(usuario):

    if not usuario.is_authenticated or not usuario.is_active:
        return Permission.objects.none()

    permisos_usuario = usuario.get_all_permissions()

    permisos = Permission.objects.select_related(
        "content_type"
    )

    ids = [
        permiso.pk
        for permiso in permisos
        if codigo_permiso(permiso) in PERMISOS_DELEGABLES
        and codigo_permiso(permiso) in permisos_usuario
    ]

    return permisos.filter(pk__in=ids)
