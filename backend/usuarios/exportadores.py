import os
from io import BytesIO
from xml.sax.saxutils import escape
from django.conf import settings
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
)
from reportlab.graphics.shapes import Drawing, String

COLOR_MARCA = colors.HexColor('#0E5E6F')
COLOR_TEXTO = colors.HexColor('#334155')
COLOR_SUAVE = colors.HexColor('#F8FAFC')
COLOR_LINEA = colors.HexColor('#E2E8F0')

HISTORIAL_ESTADO_LABEL = {
    'COMPLETADO': 'Completado',
    'RECHAZADO': 'Rechazado',
    'CANCELADO': 'Cancelado',
}

HISTORIAL_FILTRO_LABEL = {
    'todos': 'Todos',
    'completados': 'Completados',
    'cancelados': 'Cancelados/Rechazados',
}

AUDITORIA_ESTADO_LABEL = {
    'COMPLETADO': 'Completado',
    'PENDIENTE': 'Pendiente',
    'CANCELADO': 'Cancelado',
    'FALLIDO': 'Fallido',
}

AUDITORIA_FILTRO_LABEL = {
    'all': 'Todos',
    'COMPLETADO': 'Completados',
    'PENDIENTE': 'Pendientes',
    'CANCELADO': 'Cancelados',
    'FALLIDO': 'Fallidos',
}


def _safe_str(valor, default='—'):
    if valor is None:
        return default
    return escape(str(valor).strip())


def _auditoria_str(valor, default='N/A'):
    if valor is None:
        return default
    texto = str(valor).strip()
    if not texto:
        return default
    texto = texto.replace('—', '-').replace('–', '-')
    return escape(texto)


def _fmt_fecha(fecha):
    if not fecha:
        return '—'
    if hasattr(fecha, 'strftime'):
        return fecha.strftime('%d/%m/%Y')
    try:
        from datetime import datetime
        texto = str(fecha).replace('Z', '+00:00')
        return datetime.fromisoformat(texto).strftime('%d/%m/%Y')
    except Exception:
        return _safe_str(fecha)


def _metricas_historial(registro):
    duracion = registro.get('duracion')
    area = registro.get('area')

    partes = []
    try:
        h = float(duracion) if duracion is not None else None
    except (TypeError, ValueError):
        h = None

    if h is not None:
        entero = int(h)
        minutos = round((h - entero) * 60)
        if entero == 0:
            partes.append(f'{minutos} min')
        elif minutos == 0:
            partes.append(f'{entero} h')
        else:
            partes.append(f'{entero} h {minutos} min')

    if area:
        partes.append(str(area))

    return ' · '.join(partes) if partes else '—'


def _obtener_logo():
    try:
        ruta_logo = os.path.join(settings.BASE_DIR, 'staticfiles', 'img', 'Logo_modo_claro.png')
        if not os.path.exists(ruta_logo):
            raise FileNotFoundError(f"No existe en: {ruta_logo}")
        return Image(ruta_logo, width=40 * mm, height=12 * mm)
    except Exception as e:
        print(f"\n[!] ERROR LOGO: {e}")
        print("[!] Usando texto de respaldo en el encabezado.\n")
        d = Drawing(40 * mm, 12 * mm)
        s = String(0, 3 * mm, "4 NEXUS", fontName="Helvetica-Bold", fontSize=16, fillColor=COLOR_MARCA)
        d.add(s)
        return d


def _estilos_comunes():
    styles = getSampleStyleSheet()
    titulo = ParagraphStyle(
        'Titulo', parent=styles['Heading1'], fontSize=20, leading=24,
        spaceAfter=2, textColor=COLOR_MARCA, fontName='Helvetica-Bold',
    )
    subtitulo = ParagraphStyle(
        'Subtitulo', parent=styles['Normal'], fontSize=9, leading=13, textColor=COLOR_TEXTO,
    )
    celda = ParagraphStyle(
        'Celda', parent=styles['Normal'], fontSize=9, leading=12, textColor=COLOR_TEXTO,
    )
    celda_head = ParagraphStyle(
        'CeldaHead', parent=styles['Normal'], fontSize=9, leading=12,
        textColor=colors.white, fontName='Helvetica-Bold',
    )
    return titulo, subtitulo, celda, celda_head


def _generar_pie_pagina(canvas, doc_, titulo_reporte):
    canvas.saveState()
    ancho, _ = landscape(A4)
    canvas.setStrokeColor(COLOR_LINEA)
    canvas.setLineWidth(1)
    canvas.line(16 * mm, 14 * mm, ancho - 16 * mm, 14 * mm)
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(colors.HexColor('#64748B'))
    canvas.drawString(16 * mm, 9 * mm, f'4 NEXUS SOLUTIONS — {titulo_reporte}')
    canvas.drawRightString(ancho - 16 * mm, 9 * mm, f'Página {doc_.page}')
    canvas.restoreState()


def _construir_encabezado(logo, titulo_texto, subtitulo_lineas, est_titulo, est_subtitulo):
    texto_html = f"<font size='20' color='#0E5E6F'><b>{_safe_str(titulo_texto)}</b></font><br/><br/>"
    for linea in subtitulo_lineas:
        texto_html += f"<font size='9' color='#334155'>{linea}</font><br/>"

    parrafo_derecha = Paragraph(texto_html, est_subtitulo)

    tabla_header = Table(
        [[logo, parrafo_derecha]],
        colWidths=[50 * mm, 210 * mm],
    )
    tabla_header.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('ALIGN', (0, 0), (0, 0), 'LEFT'),
        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
        ('LEFTPADDING', (0, 0), (-1, -1), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('LINEBELOW', (0, 0), (-1, -1), 1.5, COLOR_MARCA),
    ]))
    return tabla_header


def generar_pdf_historial_cliente(cliente, registros, filtro='todos', busqueda=''):
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4),
        leftMargin=16 * mm, rightMargin=16 * mm,
        topMargin=16 * mm, bottomMargin=20 * mm,
        title='Historial de Servicios', author='4 Nexus',
    )

    est_titulo, est_subtitulo, celda, celda_head = _estilos_comunes()
    story = []

    logo = _obtener_logo()

    nombre_cliente = (
        f'{cliente.first_name} {cliente.last_name}'.strip()
        or getattr(cliente, 'get_full_name', lambda: '')()
        or cliente.email
    )

    lineas_subtitulo = [
        f"<b>Cliente:</b> {_safe_str(nombre_cliente)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Correo:</b> {_safe_str(cliente.email)}",
        (
            f"<b>Generado:</b> {timezone.localtime().strftime('%d/%m/%Y %H:%M')} "
            f"&nbsp;&nbsp;|&nbsp;&nbsp; <b>Filtro:</b> {HISTORIAL_FILTRO_LABEL.get(filtro, filtro)} "
            f"&nbsp;&nbsp;|&nbsp;&nbsp; <b>Búsqueda:</b> {_safe_str(busqueda or '(sin término)')}"
        ),
    ]

    story.append(_construir_encabezado(logo, 'Historial de Servicios', lineas_subtitulo, est_titulo, est_subtitulo))
    story.append(Spacer(1, 10))

    encabezados = [
        Paragraph('CÓDIGO', celda_head),
        Paragraph('FECHA', celda_head),
        Paragraph('UBICACIÓN', celda_head),
        Paragraph('PILOTO', celda_head),
        Paragraph('SERVICIO', celda_head),
        Paragraph('DRON', celda_head),
        Paragraph('MÉTRICAS', celda_head),
        Paragraph('ESTADO', celda_head),
    ]

    filas = [encabezados]
    for r in registros:
        try:
            filas.append([
                Paragraph(_safe_str(r.get('codigo') or r.get('id')), celda),
                Paragraph(_fmt_fecha(r.get('fecha')), celda),
                Paragraph(_safe_str(r.get('ubicacion')), celda),
                Paragraph(_safe_str(r.get('piloto')), celda),
                Paragraph(_safe_str(r.get('servicio')), celda),
                Paragraph(_safe_str(r.get('dron')), celda),
                Paragraph(_metricas_historial(r), celda),
                Paragraph(HISTORIAL_ESTADO_LABEL.get(r.get('estado'), _safe_str(r.get('estado'), '—')), celda),
            ])
        except Exception as e:
            print(f"Error procesando fila de historial: {e}")
            continue

    tabla = Table(
        filas, repeatRows=1,
        colWidths=[26 * mm, 24 * mm, 42 * mm, 34 * mm, 38 * mm, 32 * mm, 32 * mm, 28 * mm],
    )
    tabla.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_MARCA),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_SUAVE]),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, COLOR_LINEA),
        ('LINEBELOW', (0, 0), (-1, 0), 1.5, COLOR_MARCA),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(tabla)
    story.append(Spacer(1, 12))
    story.append(Paragraph(f'<b>Total de servicios mostrados:</b> {len(registros)}', est_subtitulo))

    doc.build(
        story,
        onFirstPage=lambda c, d: _generar_pie_pagina(c, d, 'Historial de Servicios'),
        onLaterPages=lambda c, d: _generar_pie_pagina(c, d, 'Historial de Servicios'),
    )
    buffer.seek(0)
    return buffer.getvalue()


def generar_pdf_auditoria(admin_usuario, eventos, filtro='all', busqueda=''):
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4),
        leftMargin=16 * mm, rightMargin=16 * mm,
        topMargin=16 * mm, bottomMargin=20 * mm,
        title='Bitacora de Auditoria', author='4 Nexus',
    )

    est_titulo, est_subtitulo, celda, celda_head = _estilos_comunes()
    story = []

    logo = _obtener_logo()

    nombre_admin = (
        f'{admin_usuario.first_name} {admin_usuario.last_name}'.strip()
        or admin_usuario.email
    )

    lineas_subtitulo = [
        f"<b>Administrador:</b> {_safe_str(nombre_admin)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Correo:</b> {_safe_str(admin_usuario.email)}",
        (
            f"<b>Generado:</b> {timezone.localtime().strftime('%d/%m/%Y %H:%M')} "
            f"&nbsp;&nbsp;|&nbsp;&nbsp; <b>Filtro:</b> {AUDITORIA_FILTRO_LABEL.get(filtro, filtro)} "
            f"&nbsp;&nbsp;|&nbsp;&nbsp; <b>Busqueda:</b> {_safe_str(busqueda or '(sin termino)')}"
        ),
    ]

    story.append(_construir_encabezado(logo, 'Bitacora de Auditoria', lineas_subtitulo, est_titulo, est_subtitulo))
    story.append(Spacer(1, 10))

    encabezados = [
        Paragraph('ID', celda_head),
        Paragraph('FECHA', celda_head),
        Paragraph('MODULO', celda_head),
        Paragraph('RESPONSABLE', celda_head),
        Paragraph('ACCION', celda_head),
        Paragraph('ESTADO', celda_head),
        Paragraph('SEVERIDAD', celda_head),
    ]

    filas = [encabezados]
    for evento in eventos:
        try:
            filas.append([
                Paragraph(_auditoria_str(evento.get('id')), celda),
                Paragraph(_auditoria_str(evento.get('date')), celda),
                Paragraph(_auditoria_str(evento.get('targetModule')), celda),
                Paragraph(_auditoria_str(evento.get('responsible')), celda),
                Paragraph(_auditoria_str(evento.get('action')), celda),
                Paragraph(
                    _auditoria_str(
                        AUDITORIA_ESTADO_LABEL.get(
                            evento.get('status'),
                            evento.get('status')
                        )
                    ),
                    celda,
                ),
                Paragraph(_auditoria_str(evento.get('securityLevel')), celda),
            ])
        except Exception as e:
            print(f"Error procesando fila de auditoria: {e}")
            continue

    tabla = Table(
        filas, repeatRows=1,
        colWidths=[26 * mm, 42 * mm, 44 * mm, 60 * mm, 55 * mm, 28 * mm, 26 * mm],
    )
    tabla.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_MARCA),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_SUAVE]),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, COLOR_LINEA),
        ('LINEBELOW', (0, 0), (-1, 0), 1.5, COLOR_MARCA),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(tabla)
    story.append(Spacer(1, 12))
    story.append(Paragraph(f'<b>Total de eventos mostrados:</b> {len(eventos)}', est_subtitulo))

    doc.build(
        story,
        onFirstPage=lambda c, d: _generar_pie_pagina(c, d, 'Bitacora de Auditoria'),
        onLaterPages=lambda c, d: _generar_pie_pagina(c, d, 'Bitacora de Auditoria'),
    )
    buffer.seek(0)
    return buffer.getvalue()