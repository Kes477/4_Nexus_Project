import os
import secrets
from pathlib import Path
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.models import Group
from django.db import transaction
from django.utils import timezone

from usuarios.models import (
    Usuario,
    PerfilEmpleado,
    PerfilCliente,
    Tecnico,
    Piloto,
    Vendedor,
)


class Command(BaseCommand):
    help = "Genera usuarios ficticios para demostraciones locales"

    def add_arguments(self, parser):
        parser.add_argument("--local", action="store_true")

    def handle(self, *args, **options):

        if os.environ.get("NEXUS_PERMITIR_DEMO") != "1":
            raise CommandError(
                "La generacion de cuentas demo no esta habilitada."
            )

        if not options["local"]:
            raise CommandError(
                "Utilice --local solamente en una base de desarrollo."
            )

        cuentas = [
            ("admin", ["Administrador"]),
            ("gerencia", ["Gerencia"]),
            ("ventas", ["Vendedor"]),
            ("inventario", ["Inventario"]),
            ("precios", ["Gestor de precios"]),
            ("productos", ["Gestor de productos"]),
            ("reparaciones", ["Coordinador de reparaciones"]),
            ("alquileres", ["Gestor de alquileres"]),
            ("tecnico1", ["Tecnico"]),
            ("tecnico2", ["Tecnico"]),
            ("piloto1", ["Piloto"]),
            ("piloto2", ["Piloto"]),
            ("cliente", ["Cliente"]),
            ("multirol", ["Tecnico", "Piloto", "Inventario"]),
        ]

        salida = Path.home() / "Desktop" / "Credenciales_Nexus_Demo.txt"

        if salida.exists():
            raise CommandError(
                "Ya existe el archivo de credenciales. "
                "No se modificaran las cuentas."
            )

        lineas = [
            "NEXUS - CUENTAS DE DEMOSTRACION LOCAL",
            "=" * 65,
            "",
        ]

        with transaction.atomic():

            for i, (nombre, roles) in enumerate(cuentas, start=1):

                email = f"{nombre}@demo.example.com"
                identificacion = f"999920260{i:04d}"

                if Usuario.objects.filter(email=email).exists():
                    raise CommandError(
                        f"La cuenta {email} ya existe. "
                        "No se modificaran cuentas existentes."
                    )

                grupos = [
                    Group.objects.get(name=rol)
                    for rol in roles
                ]

                clave = secrets.token_urlsafe(15) + "Aa9!"

                datos = {
                    "email": email,
                    "password": clave,
                    "no_identificacion": identificacion,
                    "first_name": nombre.capitalize(),
                    "last_name": "Demo Nexus",
                    "estado_cuenta": Usuario.EstadoCuenta.ACTIVA,
                }

                if nombre == "admin":
                    usuario = Usuario.objects.create_user(**datos)
                    usuario.is_staff = True
                    usuario.save()
                else:
                    usuario = Usuario.objects.create_user(**datos)

                usuario.groups.set(grupos)

                if "Cliente" in roles:
                    PerfilCliente.objects.get_or_create(
                        usuario=usuario
                    )
                else:
                    PerfilEmpleado.objects.get_or_create(
                        usuario=usuario,
                        defaults={
                            "codigo_empleado": f"DEMO-{i:03d}",
                            "cargo": ", ".join(roles),
                            "fecha_ingreso": timezone.localdate(),
                        }
                    )

                if "Tecnico" in roles:
                    Tecnico.objects.get_or_create(
                        usuario=usuario,
                        defaults={
                            "especialidad_tecnica": "Diagnostico de drones",
                            "certificacion_fabricante": "Demostracion",
                            "disponible": True,
                        }
                    )

                if "Piloto" in roles:
                    Piloto.objects.get_or_create(
                        usuario=usuario,
                        defaults={
                            "numero_licencia_aeronautica": f"DEMO-PIL-{i:03d}",
                            "tipo_certificacion": "Demostracion",
                            "disponible": True,
                        }
                    )

                if "Vendedor" in roles:
                    Vendedor.objects.get_or_create(
                        usuario=usuario,
                        defaults={
                            "rtn_empresa": f"999920260{i:05d}",
                            "nombre_comercial": "Ventas Nexus Demo",
                            "comision_pactada": 0,
                        }
                    )

                lineas.extend([
                    f"Usuario: {email}",
                    f"Contrasena: {clave}",
                    f"Roles: {', '.join(roles)}",
                    f"Permisos efectivos: {len(usuario.get_all_permissions())}",
                    "-" * 65,
                ])

                self.stdout.write(
                    self.style.SUCCESS(
                        f"CREADO: {email} | {', '.join(roles)}"
                    )
                )

            salida.write_text(
                chr(10).join(lineas),
                encoding="utf-8"
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Total de cuentas creadas: {len(cuentas)}"
            )
        )

        self.stdout.write(
            f"Credenciales guardadas en: {salida}"
        )
