from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import Group, Permission
from django.db import transaction


PERMISOS_INICIALES = {

    "Administrador": [
        "alquileres.entregar_alquiler",
        "alquileres.recibir_alquiler",

        "ventas.view_pedido",
        "alquileres.view_alquiler",

        "usuarios.view_piloto",
        "usuarios.view_solicitudpiloto",
        "usuarios.aprobar_solicitud_piloto",

        "pilotos.view_mision",
        "pilotos.change_mision",
        "pilotos.gestionar_estado_mision",

        "reportes.consultar_reportes",
        "reportes.exportar_reportes",
        "usuarios.consultar_historial",
        "usuarios.exportar_historial",


        "usuarios.view_usuario",
        "usuarios.add_usuario",
        "usuarios.change_usuario",
        "usuarios.gestionar_estado_usuario",
        "usuarios.configurar_permisos_rol",
        "usuarios.asignar_roles_usuario",

        "auth.view_group",
        "auth.add_group",
        "auth.change_group",
        "auth.delete_group",
        "auth.view_permission",

        "catalogo.add_categoria",
        "catalogo.add_producto",
        "catalogo.change_categoria",
        "catalogo.change_precio_variante",
        "catalogo.change_producto",
        "catalogo.delete_categoria",
        "catalogo.delete_producto",
        "catalogo.view_categoria",
        "catalogo.view_producto",
        "inventario.add_almacen",
        "inventario.add_inventario",
        "inventario.ajustar_inventario",
        "inventario.change_almacen",
        "inventario.change_estadodron",
        "inventario.registrar_entrada",
        "inventario.view_almacen",
        "inventario.view_estadodron",
        "inventario.view_inventario",
        "inventario.view_movimientoinventario",

        "reparaciones.view_ordenservicio",
        "reparaciones.add_ordenservicio",
        "reparaciones.change_ordenservicio",
        "reparaciones.asignar_tecnico",
        "reparaciones.gestionar_estado_orden",
        "reparaciones.cotizar_orden",

    ],

    "Gerencia": [
        "reportes.consultar_reportes",
        "reportes.exportar_reportes",
        "usuarios.consultar_historial",
        "usuarios.exportar_historial",
    ],

    "Cliente": [],

    "Tecnico": [],

    "Piloto": [],

    "Vendedor": [],

}


class Command(BaseCommand):

    help = "Configura los permisos iniciales de los roles."

    def add_arguments(self, parser):

        parser.add_argument(
            "--aplicar",
            action="store_true",
            help="Aplica los permisos a la base de datos."
        )

    @transaction.atomic
    def handle(self, *args, **options):

        aplicar = options["aplicar"]

        configuracion = {}

        for nombre, codigos in PERMISOS_INICIALES.items():

            permisos = []

            for codigo in codigos:

                modulo, codename = codigo.split(".", 1)

                try:

                    permiso = Permission.objects.get(
                        content_type__app_label=modulo,
                        codename=codename
                    )

                except Permission.DoesNotExist:

                    raise CommandError(
                        f"Permiso inexistente: {codigo}"
                    )

                permisos.append(permiso)

            configuracion[nombre] = permisos

        for nombre, permisos in configuracion.items():

            rol = Group.objects.filter(
                name=nombre
            ).first()

            actuales = set()

            if rol:

                actuales = set(
                    rol.permissions.values_list(
                        "pk",
                        flat=True
                    )
                )

            nuevos = [
                permiso
                for permiso in permisos
                if permiso.pk not in actuales
            ]

            self.stdout.write(
                f"\nRol: {nombre}"
            )

            self.stdout.write(
                f"Permisos actuales: {len(actuales)}"
            )

            self.stdout.write(
                f"Permisos por agregar: {len(nuevos)}"
            )

            for permiso in nuevos:

                self.stdout.write(
                    f"  + {permiso.content_type.app_label}"
                    f".{permiso.codename}"
                )

            if aplicar:

                rol, _ = Group.objects.get_or_create(
                    name=nombre
                )

                rol.permissions.add(*nuevos)

        if aplicar:

            self.stdout.write(
                self.style.SUCCESS(
                    "\nConfiguracion aplicada correctamente."
                )
            )

        else:

            self.stdout.write(
                self.style.WARNING(
                    "\nSimulacion: no se modifico la base de datos."
                )
            )
