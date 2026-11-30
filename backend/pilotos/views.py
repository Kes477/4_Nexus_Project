from django.db import transaction
from datetime import timedelta

from rest_framework import viewsets, mixins, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError, PermissionDenied
from django.db.models import Q, Case, When, Value, IntegerField
from django.http import HttpResponse
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.permissions import IsAdminUser

from .models import Mision
from .serializers import (
    MisionSerializer,
    CambiarEstadoSerializer,
    HistorialMisionSerializer,
    CATEGORIAS_TECNICAS,
    es_producto_de_vuelo,
)
from .servicios import ServicioMisionPiloto
from .politicas import SelectorPoliticas
from .exportadores import generar_pdf_bitacora, generar_pdf_facturacion
from usuarios.models import Piloto

TARIFA_RESPALDO = {
    'fumigacion': 120, 'agronomia': 120, 'agricultura': 120,
    'inspeccion_industrial': 150, 'audiovisual_pro': 100,
    'fotografia': 100, 'carreras_fpv': 100, 'topografia': 130,
    'vigilancia': 90, 'seguridad': 90,
}

ORDENAMIENTOS_PERMITIDOS = {
    'fecha_desc': ('-fecha_programada', '-id'),
    'fecha_asc': ('fecha_programada', 'id'),
    'codigo_desc': ('-id',),
    'codigo_asc': ('id',),
    'ubicacion_asc': ('ubicacion', '-fecha_programada'),
    'ubicacion_desc': ('-ubicacion', '-fecha_programada'),
    'cliente_asc': ('cliente_nombre', '-fecha_programada'),
    'cliente_desc': ('-cliente_nombre', '-fecha_programada'),
    'servicio_asc': ('categoria', '-fecha_programada'),
    'servicio_desc': ('-categoria', '-fecha_programada'),
    'dron_asc': ('dron_asignado', '-fecha_programada'),
    'dron_desc': ('-dron_asignado', '-fecha_programada'),
    'estado_asc': ('prioridad_estado', '-fecha_programada'),
    'estado_desc': ('-prioridad_estado', '-fecha_programada'),
}


def _es_mision_de_vuelo(mision):
    if mision.producto is not None and not es_producto_de_vuelo(mision.producto):
        return False
    categoria = str(mision.categoria or '').lower()
    if any(kw in categoria for kw in CATEGORIAS_TECNICAS):
        return False
    return True


def _rango_periodo(key):
    hoy = timezone.localdate()
    if key == 'semanal':
        return hoy - timedelta(days=6), hoy
    if key == 'mensual':
        desde = hoy.replace(day=1)
        siguiente = (desde + timedelta(days=32)).replace(day=1)
        hasta = siguiente - timedelta(days=1)
        return desde, hasta
    if key == 'anual':
        return hoy.replace(month=1, day=1), hoy.replace(month=12, day=31)
    return None, None


def _filtro_identidad_cliente(usuario):
    email_usuario = (usuario.email or '').strip().lower()
    nombre_completo = f"{usuario.first_name} {usuario.last_name}".strip()

    filtro = Q()
    if email_usuario:
        filtro |= Q(cliente_email__iexact=email_usuario)
    if nombre_completo:
        filtro |= Q(cliente_email__isnull=True, cliente_nombre__iexact=nombre_completo)
        filtro |= Q(cliente_email='', cliente_nombre__iexact=nombre_completo)
    return filtro


class MisionViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet
):
    serializer_class = MisionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        usuario = self.request.user
        vista = (self.request.query_params.get('vista') or '').strip().lower()

        if vista == 'cliente':
            queryset = Mision.objects.filter(
                cliente_email__iexact=usuario.email,
                tipo_mision=Mision.TipoMision.TERCEROS,
            )
        elif usuario.has_perm("pilotos.view_mision"):
            queryset = Mision.objects.all()
        else:
            alcance = Q(
                cliente_email__iexact=usuario.email,
                tipo_mision=Mision.TipoMision.TERCEROS,
            )

            if hasattr(usuario, 'perfil_piloto'):
                alcance |= Q(piloto=usuario.perfil_piloto)
                alcance |= Q(
                    piloto__isnull=True,
                    tipo_mision=Mision.TipoMision.TERCEROS,
                    estado=Mision.Estado.PENDIENTE,
                )

            queryset = Mision.objects.filter(alcance)

        tipo_mision = self.request.query_params.get('tipo_mision', None)
        if tipo_mision:
            queryset = queryset.filter(tipo_mision=tipo_mision)

        estado = self.request.query_params.get('estado', None)
        if estado:
            queryset = queryset.filter(estado=estado)

        categoria = self.request.query_params.get('categoria', None)
        if categoria:
            queryset = queryset.filter(categoria=categoria)

        ubicacion = (self.request.query_params.get('ubicacion') or '').strip()
        if ubicacion and ubicacion.upper() != 'TODAS':
            queryset = queryset.filter(ubicacion__iexact=ubicacion)

        queryset = queryset.annotate(
            prioridad_estado=Case(
                When(estado=Mision.Estado.EN_CURSO, then=Value(1)),
                When(estado=Mision.Estado.ACEPTADA, then=Value(2)),
                When(estado=Mision.Estado.PENDIENTE, then=Value(3)),
                When(estado=Mision.Estado.COMPLETADA, then=Value(4)),
                When(estado=Mision.Estado.RECHAZADA, then=Value(5)),
                When(estado=Mision.Estado.CANCELADA, then=Value(6)),
                default=Value(7),
                output_field=IntegerField(),
            )
        )

        orden = (self.request.query_params.get('orden') or 'estado_asc').strip().lower()
        campos_orden = ORDENAMIENTOS_PERMITIDOS.get(orden, ('prioridad_estado', '-fecha_programada'))

        return queryset.select_related('piloto__usuario', 'producto').order_by(*campos_orden)

    def perform_update(self, serializer):
        usuario = self.request.user
        mision = serializer.instance

        autorizado = (
            hasattr(usuario, 'perfil_piloto')
            and mision.piloto_id == usuario.perfil_piloto.pk
        )

        autorizado = autorizado or usuario.has_perms((
            "pilotos.view_mision",
            "pilotos.change_mision",
        ))

        if not autorizado:
            raise PermissionDenied(
                'Solo el piloto asignado puede editar esta mision.'
            )

        serializer.save()

    def perform_create(self, serializer):
        usuario = self.request.user
        tipo_mision = serializer.validated_data.get('tipo_mision', Mision.TipoMision.TERCEROS)

        if tipo_mision == Mision.TipoMision.PERSONAL:
            if not hasattr(usuario, 'perfil_piloto'):
                raise ValidationError({'detail': 'Solo los pilotos pueden crear misiones personales.'})

            serializer.save(
                piloto=usuario.perfil_piloto,
                tipo_mision=Mision.TipoMision.PERSONAL,
                estado=Mision.Estado.PENDIENTE
            )
        else:
            nombre_completo = f"{usuario.first_name} {usuario.last_name}".strip()
            if not nombre_completo:
                nombre_completo = usuario.email
            serializer.save(
                cliente_nombre=nombre_completo,
                cliente_email=usuario.email,
                tipo_mision=Mision.TipoMision.TERCEROS,
                estado=Mision.Estado.PENDIENTE
            )

    @action(detail=False, methods=['get'], url_path='ubicaciones')
    def ubicaciones(self, request):
        queryset = self.get_queryset()
        lista = (
            queryset
            .exclude(ubicacion__isnull=True)
            .exclude(ubicacion__exact='')
            .values_list('ubicacion', flat=True)
            .distinct()
            .order_by('ubicacion')
        )
        return Response(list(lista), status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch'])
    @transaction.atomic
    def cambiar_estado(self, request, pk=None):
        mision = self.get_object()
        mision = Mision.objects.select_for_update().get(pk=mision.pk)

        if not self.get_queryset().filter(pk=mision.pk).exists():
            return Response(
                {'detail': 'La mision ya no esta disponible.'},
                status=status.HTTP_409_CONFLICT
            )

        serializer = CambiarEstadoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        nuevo_estado = serializer.validated_data['estado']

        es_mision_libre_pendiente = (
            mision.piloto_id is None
            and mision.estado == Mision.Estado.PENDIENTE
            and mision.tipo_mision == Mision.TipoMision.TERCEROS
        )

        if nuevo_estado == Mision.Estado.ACEPTADA:
            if not hasattr(request.user, 'perfil_piloto'):
                return Response({'detail': 'Solo los pilotos pueden aceptar misiones.'}, status=status.HTTP_403_FORBIDDEN)

            if mision.piloto_id is None:
                asignadas = Mision.objects.filter(pk=mision.pk, piloto__isnull=True).update(piloto=request.user.perfil_piloto)
                if asignadas == 0:
                    return Response({'detail': 'La misión ya fue asignada a otro piloto.'}, status=status.HTTP_409_CONFLICT)
                mision.refresh_from_db()

            if mision.piloto != request.user.perfil_piloto:
                return Response({'detail': 'Solo el piloto asignado puede modificar esta misión'}, status=status.HTTP_403_FORBIDDEN)

        elif es_mision_libre_pendiente and nuevo_estado == Mision.Estado.RECHAZADA:
            if not hasattr(request.user, 'perfil_piloto'):
                return Response({'detail': 'Solo los pilotos pueden rechazar misiones.'}, status=status.HTTP_403_FORBIDDEN)

            mision.piloto = request.user.perfil_piloto
            mision.save(update_fields=['piloto'])

        else:
            politica = SelectorPoliticas.obtener(request.user, nuevo_estado)
            try:
                politica.autorizar(request.user, mision)
            except Exception as e:
                return Response({'detail': str(e)}, status=status.HTTP_403_FORBIDDEN)

        try:
            mision_actualizada = ServicioMisionPiloto.cambiar_estado(mision, nuevo_estado)
            return Response(
                MisionSerializer(mision_actualizada, context={'request': request}).data,
                status=status.HTTP_200_OK,
            )
        except ValueError as e:
            transaction.set_rollback(True)
            return Response({'detail': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=False, methods=['get'], url_path='historial')
    def historial(self, request):
        usuario = request.user

        if not hasattr(usuario, 'perfil_piloto'):
            return Response(
                {'detail': 'Solo un piloto puede consultar su historial.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        piloto = usuario.perfil_piloto

        misiones_completadas = Mision.objects.filter(
            piloto=piloto,
            estado=Mision.Estado.COMPLETADA,
            tipo_mision=Mision.TipoMision.TERCEROS
        ).select_related('producto').prefetch_related('resenias').order_by('-fecha_programada')

        filtro_categoria = request.query_params.get('categoria')
        if filtro_categoria:
            misiones_completadas = misiones_completadas.filter(categoria=filtro_categoria)

        misiones_vuelo = [m for m in misiones_completadas if _es_mision_de_vuelo(m)]

        serializer = HistorialMisionSerializer(misiones_vuelo, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def _calcular_metricas_para(self, piloto, modo, categoria):
        qs = Mision.objects.filter(
            piloto=piloto, tipo_mision=modo, categoria=categoria
        ).prefetch_related('resenias')
        completadas = qs.filter(estado=Mision.Estado.COMPLETADA)
        activas = qs.filter(estado__in=[Mision.Estado.ACEPTADA, Mision.Estado.EN_CURSO])

        horas = 0.0
        for m in completadas:
            if m.fecha_cierre and m.fecha_creacion:
                diff = (m.fecha_cierre - m.fecha_creacion).total_seconds() / 3600
                if diff > 0:
                    horas += diff

        capturas = sum(int(m.capturas_generadas or 0) for m in completadas)
        distancia = float(sum(float(m.distancia_km or 0) for m in completadas))
        drones = qs.exclude(dron_asignado='').values_list('dron_asignado', flat=True).distinct().count()

        facturacion_total = 0.0
        horas_comerciales = 0.0
        if modo == Mision.TipoMision.TERCEROS:
            for registro in self._calcular_facturacion(piloto, categoria=categoria):
                facturacion_total += float(registro['monto'] or 0)
                horas_comerciales += float(registro['horas'] or 0)

        calificaciones = []
        for m in completadas:
            for resenia in m.resenias.all():
                try:
                    valor = float(resenia.calificacion)
                except (TypeError, ValueError):
                    continue
                if valor > 0:
                    calificaciones.append(valor)

        reputacion = None
        if calificaciones:
            reputacion = round(sum(calificaciones) / len(calificaciones), 2)

        return {
            'horas_vuelo': round(horas, 2),
            'capturas': capturas,
            'distancia_km': round(distancia, 2),
            'drones_hangar': drones,
            'facturacion': round(facturacion_total, 2),
            'contratos_activos': activas.count(),
            'horas_comerciales': round(horas_comerciales, 2),
            'reputacion': reputacion,
            'misiones_completadas': completadas.count(),
            'misiones_totales': qs.count(),
        }

    @action(detail=False, methods=['get'], url_path='resumen')
    def resumen(self, request):
        usuario = request.user

        if not hasattr(usuario, 'perfil_piloto'):
            return Response(
                {'detail': 'Solo un piloto puede consultar sus métricas.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        piloto = usuario.perfil_piloto
        modo = (request.query_params.get('modo') or 'PERSONAL').upper()

        categorias = (
            Mision.objects
            .filter(piloto=piloto, tipo_mision=modo)
            .exclude(categoria='')
            .values_list('categoria', flat=True)
            .distinct()
            .order_by('categoria')
        )

        resultado = []
        for cat in categorias:
            resultado.append({
                'id': cat,
                'metricas': self._calcular_metricas_para(piloto, modo, cat),
            })

        return Response({'modo': modo, 'categorias': resultado}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['get'], url_path='exportar-pdf')
    def exportar_pdf(self, request):
        usuario = request.user

        if not hasattr(usuario, 'perfil_piloto'):
            return Response(
                {'detail': 'Solo un piloto puede exportar su bitácora.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        piloto = usuario.perfil_piloto
        misiones = self.get_queryset().filter(piloto=piloto)

        busqueda = (request.query_params.get('busqueda') or '').strip()
        filtro = (request.query_params.get('filtro') or 'todos').strip()

        if busqueda:
            misiones = misiones.filter(
                Q(ubicacion__icontains=busqueda)
                | Q(descripcion__icontains=busqueda)
                | Q(dron_asignado__icontains=busqueda)
                | Q(categoria__icontains=busqueda)
                | Q(cliente_nombre__icontains=busqueda)
            )

        estados_por_filtro = {
            'todos': None,
            'EN_CURSO': ['EN_CURSO'],
            'ACEPTADA': ['ACEPTADA'],
            'PENDIENTE': ['PENDIENTE'],
            'COMPLETADA': ['COMPLETADA'],
            'RECHAZADA': ['RECHAZADA'],
            'CANCELADA': ['CANCELADA'],
            'completados': ['COMPLETADA'],
            'en_proceso': ['ACEPTADA', 'EN_CURSO'],
            'alertas': ['RECHAZADA', 'CANCELADA'],
            'pendientes': ['PENDIENTE'],
        }
        estados = estados_por_filtro.get(filtro)
        if estados:
            misiones = misiones.filter(estado__in=estados)

        pdf_bytes = generar_pdf_bitacora(
            piloto, list(misiones), filtro=filtro, busqueda=busqueda,
        )

        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="bitacora_vuelos.pdf"'
        return response

    def _calcular_facturacion(self, piloto, categoria=None):
        qs = Mision.objects.filter(
            piloto=piloto,
            estado=Mision.Estado.COMPLETADA,
            tipo_mision=Mision.TipoMision.TERCEROS,
        ).select_related('producto').prefetch_related('producto__variantes').order_by('-fecha_programada')

        if categoria:
            qs = qs.filter(categoria=categoria)

        data = []
        for m in qs:
            if not _es_mision_de_vuelo(m):
                continue

            horas = None
            if m.fecha_cierre and m.fecha_creacion:
                horas = round((m.fecha_cierre - m.fecha_creacion).total_seconds() / 3600, 1)

            monto = 0
            if m.producto:
                variantes = list(m.producto.variantes.all())
                if variantes:
                    monto = float(variantes[0].precio)

            if monto == 0:
                tarifa_respaldo = TARIFA_RESPALDO.get(m.categoria, 0)
                monto = round((horas or 0) * tarifa_respaldo, 2)

            cliente = (m.cliente_nombre or '').strip() or (m.cliente_email or '').strip() or 'Sin especificar'

            data.append({
                'id': m.id,
                'fecha': m.fecha_programada,
                'cliente': cliente,
                'cliente_nombre': cliente,
                'categoria': m.categoria,
                'referencia': m.descripcion or m.ubicacion or f'MIS-{m.id}',
                'horas': horas or 0,
                'monto': monto,
                'estado': m.estado,
            })

        return data

    @action(detail=False, methods=['get'], url_path='facturacion')
    def facturacion(self, request):
        usuario = request.user

        if not hasattr(usuario, 'perfil_piloto'):
            return Response(
                {'detail': 'Solo un piloto puede consultar su facturación.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        categoria = request.query_params.get('categoria') or None
        return Response(
            self._calcular_facturacion(usuario.perfil_piloto, categoria=categoria),
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=['get'], url_path='facturacion/exportar-pdf')
    def exportar_pdf_facturacion(self, request):
        usuario = request.user

        if not hasattr(usuario, 'perfil_piloto'):
            return Response(
                {'detail': 'Solo un piloto puede exportar su facturación.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        piloto = usuario.perfil_piloto
        periodo = (request.query_params.get('periodo') or 'mensual').strip()
        categoria = (request.query_params.get('categoria') or 'TODAS').strip()

        registros = self._calcular_facturacion(piloto)

        if categoria and categoria != 'TODAS':
            registros = [r for r in registros if r['categoria'] == categoria]

        desde, hasta = _rango_periodo(periodo)
        if desde and hasta:
            registros = [r for r in registros if desde <= r['fecha'] <= hasta]

        total_periodo = sum(float(r['monto'] or 0) for r in registros)

        pdf_bytes = generar_pdf_facturacion(
            piloto, registros, periodo=periodo, categoria=categoria, total_periodo=total_periodo,
        )

        response = HttpResponse(pdf_bytes, content_type='application/pdf')
        response['Content-Disposition'] = 'attachment; filename="facturacion.pdf"'
        return response


from rest_framework.permissions import BasePermission


class PuedeConsultarPilotos(BasePermission):
    def has_permission(self, request, view):
        usuario = request.user
        return bool(
            usuario.is_authenticated
            and usuario.is_active
            and usuario.has_perm("usuarios.view_piloto")
        )


class TotalPilotosView(APIView):
    permission_classes = [PuedeConsultarPilotos]

    def get(self, request):
        total = Piloto.objects.count()
        return Response({'total': total})
