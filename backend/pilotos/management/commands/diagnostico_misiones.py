from django.core.management.base import BaseCommand
from django.db.models import Q

from pilotos.models import Mision
from usuarios.models import Usuario


class Command(BaseCommand):
    help = 'Diagnostica por qué un cliente no ve sus misiones'

    def add_arguments(self, parser):
        parser.add_argument('email', type=str, help='Email del cliente')

    def handle(self, *args, **options):
        email = options['email'].strip().lower()

        try:
            usuario = Usuario.objects.get(email__iexact=email)
        except Usuario.DoesNotExist:
            self.stdout.write(self.style.ERROR(f'No existe usuario con email {email}'))
            return

        nombre_completo = f"{usuario.first_name} {usuario.last_name}".strip()

        self.stdout.write(self.style.HTTP_INFO('=== USUARIO ==='))
        self.stdout.write(f'ID: {usuario.pk}')
        self.stdout.write(f'Email: {usuario.email}')
        self.stdout.write(f'Nombre completo: "{nombre_completo}"')
        self.stdout.write(f'is_staff: {usuario.is_staff}')
        self.stdout.write(f'is_active: {usuario.is_active}')
        self.stdout.write(f'Tiene perfil_piloto: {hasattr(usuario, "perfil_piloto")}')

        total_terceros = Mision.objects.filter(tipo_mision=Mision.TipoMision.TERCEROS).count()
        self.stdout.write('')
        self.stdout.write(self.style.HTTP_INFO('=== MISIONES TERCEROS EN BD ==='))
        self.stdout.write(f'Total: {total_terceros}')

        coincidencias_email = Mision.objects.filter(
            tipo_mision=Mision.TipoMision.TERCEROS,
            cliente_email__iexact=usuario.email,
        )
        self.stdout.write(f'Por cliente_email (iexact): {coincidencias_email.count()}')

        coincidencias_nombre = Mision.objects.filter(
            tipo_mision=Mision.TipoMision.TERCEROS,
            cliente_nombre__iexact=nombre_completo,
        )
        self.stdout.write(f'Por cliente_nombre (iexact): {coincidencias_nombre.count()}')

        filtro_final = Mision.objects.filter(
            Q(cliente_email__iexact=usuario.email)
            | Q(cliente_email__isnull=True, cliente_nombre__iexact=nombre_completo)
            | Q(cliente_email='', cliente_nombre__iexact=nombre_completo),
            tipo_mision=Mision.TipoMision.TERCEROS,
        )
        self.stdout.write(self.style.SUCCESS(f'Filtro final del cliente: {filtro_final.count()} misiones'))

        self.stdout.write('')
        self.stdout.write(self.style.HTTP_INFO('=== DETALLE DEL FILTRO FINAL ==='))
        for m in filtro_final.order_by('-fecha_programada'):
            self.stdout.write(
                f'  MIS-{m.id:04d} | estado={m.estado} | '
                f'cliente_email="{m.cliente_email}" | '
                f'cliente_nombre="{m.cliente_nombre}" | '
                f'piloto_id={m.piloto_id} | fecha={m.fecha_programada}'
            )

        if filtro_final.count() == 0:
            self.stdout.write('')
            self.stdout.write(self.style.WARNING('=== MISIONES SOSPECHOSAS (posibles huérfanas) ==='))
            sospechosas = Mision.objects.filter(
                tipo_mision=Mision.TipoMision.TERCEROS,
            ).filter(
                Q(cliente_email__isnull=True) | Q(cliente_email='')
            ).order_by('-fecha_programada')[:20]

            for m in sospechosas:
                self.stdout.write(
                    f'  MIS-{m.id:04d} | estado={m.estado} | '
                    f'cliente_nombre="{m.cliente_nombre}" | cliente_email="{m.cliente_email}"'
                )