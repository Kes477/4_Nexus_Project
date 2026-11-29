from pilotos.models import Mision
from .models import Usuario, SolicitudPiloto, PasswordResetCode


MESES_ES = {
    1: 'Ene', 2: 'Feb', 3: 'Mar', 4: 'Abr', 5: 'May', 6: 'Jun',
    7: 'Jul', 8: 'Ago', 9: 'Sep', 10: 'Oct', 11: 'Nov', 12: 'Dic',
}


def _label_usuario(usuario):
    if not usuario:
        return '—'
    nombre = f'{usuario.first_name} {usuario.last_name}'.strip()
    return f'{nombre} ({usuario.email})' if nombre else usuario.email


def _fmt_fecha_legible(dt):
    if not dt:
        return '—'
    return (
        f'{dt.day:02d} {MESES_ES.get(dt.month, "---")} {dt.year}, '
        f'{dt.strftime("%I:%M %p")}'
    )


MAPA_ESTADO_MISION = {
    'COMPLETADA': 'COMPLETADO',
    'CANCELADA': 'CANCELADO',
    'RECHAZADA': 'CANCELADO',
    'PENDIENTE': 'PENDIENTE',
    'ACEPTADA': 'PENDIENTE',
    'EN_CURSO': 'PENDIENTE',
}


MAPA_FILTRO_ESTADO = {
    'all': None,
    'COMPLETADO': 'COMPLETADO',
    'PENDIENTE': 'PENDIENTE',
    'CANCELADO': 'CANCELADO',
    'FALLIDO': 'FALLIDO',
}


def construir_eventos_auditoria(filtro_estado='all', busqueda=''):
    eventos = []

    for usuario in Usuario.objects.all().order_by('-date_joined')[:200]:
        eventos.append({
            'id': f'USR-{usuario.pk:04d}',
            'fecha_iso': usuario.date_joined.isoformat() if usuario.date_joined else '',
            'date': _fmt_fecha_legible(usuario.date_joined),
            'targetModule': 'Usuarios',
            'responsible': _label_usuario(usuario),
            'status': 'COMPLETADO',
            'terminalIp': 'No registrada',
            'actionDetails': (
                f'Cuenta creada con estado '
                f'{usuario.get_estado_cuenta_display()}. '
                f'Identificación: {usuario.no_identificacion}.'
            ),
            'securityLevel': 'Baja',
            'duration': '—',
            'affectedCount': '1 usuario',
            'action': 'Registro de cuenta',
            'tipo': 'registro_usuario',
        })

    for solicitud in (
        SolicitudPiloto.objects
        .select_related('usuario')
        .order_by('-fecha_solicitud')[:200]
    ):
        eventos.append({
            'id': f'SOL-{solicitud.pk:04d}',
            'fecha_iso': solicitud.fecha_solicitud.isoformat() if solicitud.fecha_solicitud else '',
            'date': _fmt_fecha_legible(solicitud.fecha_solicitud),
            'targetModule': 'Solicitudes de Piloto',
            'responsible': _label_usuario(solicitud.usuario),
            'status': 'COMPLETADO' if solicitud.revisada else 'PENDIENTE',
            'terminalIp': 'No registrada',
            'actionDetails': (
                f'Solicitud de rol Piloto. '
                f'Licencia: {solicitud.numero_licencia_aeronautica}. '
                f'Certificación: {solicitud.tipo_certificacion or "—"}.'
            ),
            'securityLevel': 'Media',
            'duration': '—',
            'affectedCount': '1 usuario',
            'action': 'Solicitud de rol Piloto',
            'tipo': 'solicitud_piloto',
        })

    for mision in (
        Mision.objects
        .select_related('piloto__usuario')
        .order_by('-fecha_programada')[:200]
    ):
        piloto_usuario = mision.piloto.usuario if mision.piloto else None
        estado_evento = MAPA_ESTADO_MISION.get(mision.estado, 'PENDIENTE')
        severidad = 'Alta' if mision.estado in ('CANCELADA', 'RECHAZADA') else 'Baja'
        eventos.append({
            'id': f'MIS-{mision.pk:04d}',
            'fecha_iso': mision.fecha_creacion.isoformat() if mision.fecha_creacion else '',
            'date': _fmt_fecha_legible(mision.fecha_creacion),
            'targetModule': 'Misiones',
            'responsible': _label_usuario(piloto_usuario),
            'status': estado_evento,
            'terminalIp': 'No registrada',
            'actionDetails': (
                f'Misión {mision.get_estado_display()}. '
                f'Servicio: {(mision.categoria or "").replace("_", " ").title()}. '
                f'Ubicación: {mision.ubicacion}. '
                f'Dron: {mision.dron_asignado}.'
            ),
            'securityLevel': severidad,
            'duration': '—',
            'affectedCount': f'1 misión ({mision.categoria})',
            'action': f'Misión {mision.get_estado_display()}',
            'tipo': 'mision',
        })

    for reset in (
        PasswordResetCode.objects
        .select_related('usuario')
        .order_by('-created_at')[:200]
    ):
        eventos.append({
            'id': f'PWD-{reset.pk:04d}',
            'fecha_iso': reset.created_at.isoformat() if reset.created_at else '',
            'date': _fmt_fecha_legible(reset.created_at),
            'targetModule': 'Seguridad',
            'responsible': _label_usuario(reset.usuario),
            'status': 'COMPLETADO' if reset.is_used else 'PENDIENTE',
            'terminalIp': 'No registrada',
            'actionDetails': (
                f'Código de recuperación '
                f'{"utilizado" if reset.is_used else "pendiente de uso"}. '
                f'Generado: {_fmt_fecha_legible(reset.created_at)}.'
            ),
            'securityLevel': 'Media',
            'duration': '—',
            'affectedCount': '1 cuenta',
            'action': 'Recuperación de contraseña',
            'tipo': 'reset_password',
        })

    eventos.sort(key=lambda e: e['fecha_iso'], reverse=True)

    estado_objetivo = MAPA_FILTRO_ESTADO.get(filtro_estado)
    if estado_objetivo:
        eventos = [e for e in eventos if e['status'] == estado_objetivo]

    if busqueda:
        term = busqueda.strip().lower()
        eventos = [
            e for e in eventos
            if any(
                term in str(e.get(campo) or '').lower()
                for campo in (
                    'id', 'targetModule', 'responsible',
                    'action', 'actionDetails',
                )
            )
        ]

    return eventos