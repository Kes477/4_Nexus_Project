from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import Group, Permission
from django.db import transaction


class Command(BaseCommand):
    help = "Configura los roles operativos de Nexus"

    @transaction.atomic
    def handle(self, *args, **options):

        matriz = {
            "Gerencia": [
                "catalogo.view_categoria",
                "catalogo.view_producto",
                "inventario.view_almacen",
                "inventario.view_inventario",
                "inventario.view_movimientoinventario",
                "inventario.view_estadodron",
                "reparaciones.view_ordenservicio",
                "reportes.consultar_reportes",
                "reportes.exportar_reportes",
                "usuarios.consultar_historial",
                "usuarios.exportar_historial",
                "usuarios.view_piloto",
                "pilotos.view_mision",
                "ventas.view_pedido",
                "alquileres.view_alquiler",
            ],

            "Vendedor": [
                "catalogo.view_categoria",
                "catalogo.view_producto",
                "inventario.view_inventario",
                "ventas.view_pedido",
                "alquileres.view_alquiler",
            ],

            "Inventario": [
                "catalogo.view_producto",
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
            ],

            "Gestor de precios": [
                "catalogo.view_producto",
                "catalogo.change_precio_variante",
            ],

            "Gestor de productos": [
                "catalogo.view_categoria",
                "catalogo.view_producto",
                "catalogo.add_producto",
                "catalogo.change_producto",
            ],

            "Coordinador de reparaciones": [
                "reparaciones.view_ordenservicio",
                "reparaciones.asignar_tecnico",
                "reparaciones.gestionar_estado_orden",
                "reparaciones.cotizar_orden",
            ],

            "Gestor de alquileres": [
                "alquileres.view_alquiler",
                "alquileres.entregar_alquiler",
                "alquileres.recibir_alquiler",
            ],

            "Tecnico": [],
            "Piloto": [],
            "Cliente": [],
        }

        disponibles = {
            f"{p.content_type.app_label}.{p.codename}": p
            for p in Permission.objects.select_related("content_type")
        }

        faltantes = sorted({
            codigo
            for permisos in matriz.values()
            for codigo in permisos
            if codigo not in disponibles
        })

        if faltantes:
            raise CommandError(
                "Permisos inexistentes: " + ", ".join(faltantes)
            )

        for nombre, permisos in matriz.items():
            grupo, creado = Group.objects.get_or_create(name=nombre)

            anteriores = grupo.permissions.count()

            grupo.permissions.add(
                *(disponibles[p] for p in permisos)
            )

            total = grupo.permissions.count()

            self.stdout.write(
                self.style.SUCCESS(
                    f"{nombre}: {total} permisos "
                    f"(agregados: {total - anteriores})"
                )
            )

        self.stdout.write(
            self.style.SUCCESS("Roles configurados correctamente.")
        )
