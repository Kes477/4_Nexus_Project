from django.core.management.base import BaseCommand
from django.db.models import Q

from pilotos.models import Mision
from usuarios.models import Usuario


class Command(BaseCommand):
    help = 'Rellena cliente_email en misiones TERCEROS que lo tienen vacío'

    def add_arguments(self, parser):
        parser.add_argument('--dry-run', action='store_true', help='Solo muestra, no guarda')

    def handle(self, *args, **options):
        dry_run = options['dry_run']

        huerfanas = Mision.objects.filter(
            tipo_mision=Mision.TipoMision.TERCEROS,
        ).filter(
            Q(cliente_email__isnull=True) | Q(cliente_email='')
        ).exclude(cliente_nombre__isnull=True).exclude(cliente_nombre='')

        self.stdout.write(f'Misiones huérfanas encontradas: {huerfanas.count()}')

        actualizadas = 0
        ambiguas = 0
        no_encontradas = 0

        for mision in huerfanas:
            nombre = mision.cliente_nombre.strip()
            candidatos = Usuario.objects.filter(
                is_staff=False,
                perfil_piloto__isnull=True,
            ).filter(
                Q(first_name__iexact=nombre)
                | Q(email__iexact=nombre)
            )

            if not candidatos.exists():
                partes = nombre.split()
                if len(partes) >= 2:
                    candidatos = Usuario.objects.filter(
                        first_name__iexact=partes[0],
                        last_name__iexact=' '.join(partes[1:]),
                        is_staff=False,
                        perfil_piloto__isnull=True,
                    )

            if candidatos.count() == 1:
                usuario = candidatos.first()
                self.stdout.write(
                    f'MIS-{mision.id:04d} | "{nombre}" -> {usuario.email}'
                )
                if not dry_run:
                    mision.cliente_email = usuario.email
                    mision.save(update_fields=['cliente_email'])
                actualizadas += 1
            elif candidatos.count() > 1:
                self.stdout.write(
                    self.style.WARNING(f'MIS-{mision.id:04d} | "{nombre}" -> AMBIGUO ({candidatos.count()} candidatos)')
                )
                ambiguas += 1
            else:
                self.stdout.write(
                    self.style.WARNING(f'MIS-{mision.id:04d} | "{nombre}" -> SIN MATCH')
                )
                no_encontradas += 1

        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS(
            f'Actualizadas: {actualizadas} | Ambiguas: {ambiguas} | Sin match: {no_encontradas}'
        ))
        if dry_run:
            self.stdout.write(self.style.WARNING('DRY RUN: no se guardó nada'))