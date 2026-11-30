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

ESTADO_LABEL = {
    'PENDIENTE': 'Pendiente', 'ACEPTADA': 'Aceptada', 'EN_CURSO': 'En Curso',
    'COMPLETADA': 'Completada', 'RECHAZADA': 'Rechazada', 'CANCELADA': 'Cancelada',
}

FILTRO_LABEL = {
    'todos': 'Todos', 'completados': 'Completados', 'en_proceso': 'En proceso',
    'alertas': 'Alertas', 'pendientes': 'Pendientes',
    'EN_CURSO': 'En curso', 'ACEPTADA': 'Aceptada', 'PENDIENTE': 'Pendiente',
    'COMPLETADA': 'Completada', 'RECHAZADA': 'Rechazada', 'CANCELADA': 'Cancelada',
}

PERIODO_LABEL = {
    'semanal': 'Semanal', 'mensual': 'Mensual', 'anual': 'Anual',
}


def _safe_str(valor, default='—'):
    if valor is None:
        return default
    return escape(str(valor).strip())


def _fmt_fecha(fecha):
    if not fecha:
        return '—'
    if hasattr(fecha, 'strftime'):
        return fecha.strftime('%d/%m/%Y')
    return _safe_str(fecha)


def _fmt_duracion(horas):
    if horas is None:
        return '—'
    try:
        h = float(horas)
    except (TypeError, ValueError):
        return '—'
    entero = int(h)
    minutos = round((h - entero) * 60)
    if entero == 0:
        return f'{minutos} min'
    if minutos == 0:
        return f'{entero} h'
    return f'{entero} h {minutos} min'


def _fmt_horas_simple(n):
    try:
        return f'{float(n or 0):.1f} h'
    except (TypeError, ValueError):
        return '0.0 h'


def _fmt_money(n):
    try:
        return f'L {float(n or 0):,.2f}'
    except (TypeError, ValueError):
        return 'L 0.00'


def _fmt_categoria(cat):
    if not cat:
        return '—'
    if cat == 'TODAS':
        return 'Todos los servicios'
    return _safe_str(cat).replace('_', ' ').title()


def _get_cliente(m):
    nombre = getattr(m, 'cliente_nombre', None) or getattr(m, 'cliente', None)
    if not nombre or str(nombre).strip() == '' or str(nombre).lower() == 'uso personal':
        return 'Uso Personal'
    return _safe_str(nombre)


def _calcular_duracion(m):
    try:
        if getattr(m, 'fecha_creacion', None) and getattr(m, 'fecha_cierre', None):
            diff = m.fecha_cierre - m.fecha_creacion
            horas = diff.total_seconds() / 3600
            return horas if horas > 0 else None
    except Exception:
        return None
    return None


def _obtener_logo():
    try:
        ruta_logo = os.path.join(settings.BASE_DIR, 'staticfiles', 'img', 'Logo_modo_claro.png')
        if not os.path.exists(ruta_logo):
            raise FileNotFoundError(f"No existe en: {ruta_logo}")

        return Image(ruta_logo, width=40*mm, height=12*mm)
    except Exception as e:
        print(f"\n[!] ERROR LOGO: {e}")
        print("[!] Usando texto de respaldo en el encabezado.\n")

        d = Drawing(40*mm, 12*mm)
        s = String(0, 3*mm, "4 NEXUS", fontName="Helvetica-Bold", fontSize=16, fillColor=COLOR_MARCA)
        d.add(s)
        return d


def _estilos_comunes():
    styles = getSampleStyleSheet()
    titulo = ParagraphStyle('Titulo', parent=styles['Heading1'], fontSize=20, leading=24, spaceAfter=2, textColor=COLOR_MARCA, fontName='Helvetica-Bold')
    subtitulo = ParagraphStyle('Subtitulo', parent=styles['Normal'], fontSize=9, leading=13, textColor=COLOR_TEXTO)
    celda = ParagraphStyle('Celda', parent=styles['Normal'], fontSize=9, leading=12, textColor=COLOR_TEXTO)
    celda_head = ParagraphStyle('CeldaHead', parent=styles['Normal'], fontSize=9, leading=12, textColor=colors.white, fontName='Helvetica-Bold')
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
        colWidths=[50 * mm, 210 * mm]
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


def generar_pdf_bitacora(piloto, misiones, filtro='todos', busqueda=''):
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4),
        leftMargin=16 * mm, rightMargin=16 * mm, topMargin=16 * mm, bottomMargin=20 * mm,
        title='Bitácora de Vuelos', author='4 Nexus',
    )

    est_titulo, est_subtitulo, celda, celda_head = _estilos_comunes()
    story = []

    logo = _obtener_logo()
    nombre_piloto = f'{piloto.usuario.first_name} {piloto.usuario.last_name}'.strip() or 'Piloto'

    lineas_subtitulo = [
        f"<b>Piloto:</b> {_safe_str(nombre_piloto)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Licencia:</b> {_safe_str(piloto.numero_licencia_aeronautica or 'No registrada')}",
        f"<b>Generado:</b> {timezone.localtime().strftime('%d/%m/%Y %H:%M')} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Filtro:</b> {FILTRO_LABEL.get(filtro, filtro)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Búsqueda:</b> {_safe_str(busqueda or '(sin término)')}"
    ]

    story.append(_construir_encabezado(logo, 'Bitácora de Vuelos', lineas_subtitulo, est_titulo, est_subtitulo))
    story.append(Spacer(1, 10))

    encabezados = [
        Paragraph('CÓDIGO', celda_head), Paragraph('FECHA', celda_head),
        Paragraph('UBICACIÓN', celda_head), Paragraph('CLIENTE', celda_head),
        Paragraph('SERVICIO', celda_head), Paragraph('DRON', celda_head),
        Paragraph('DURACIÓN', celda_head), Paragraph('ESTADO', celda_head),
    ]

    filas = [encabezados]
    for m in misiones:
        try:
            duracion = _calcular_duracion(m)
            cliente = _get_cliente(m)
            filas.append([
                Paragraph(f'MIS-{str(m.id).zfill(4)}', celda),
                Paragraph(_fmt_fecha(m.fecha_programada), celda),
                Paragraph(_safe_str(m.ubicacion), celda),
                Paragraph(cliente, celda),
                Paragraph(_fmt_categoria(m.categoria), celda),
                Paragraph(_safe_str(m.dron_asignado), celda),
                Paragraph(_fmt_duracion(duracion), celda),
                Paragraph(ESTADO_LABEL.get(m.estado, _safe_str(m.estado, '—')), celda),
            ])
        except Exception as e:
            print(f"Error procesando fila de misión {m.id}: {e}")
            continue

    tabla = Table(filas, repeatRows=1, colWidths=[24 * mm, 24 * mm, 45 * mm, 38 * mm, 38 * mm, 38 * mm, 25 * mm, 28 * mm])
    tabla.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_MARCA), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_SUAVE]),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, COLOR_LINEA), ('LINEBELOW', (0, 0), (-1, 0), 1.5, COLOR_MARCA),
        ('LEFTPADDING', (0, 0), (-1, -1), 6), ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(tabla)
    story.append(Spacer(1, 12))
    story.append(Paragraph(f'<b>Total de vuelos mostrados:</b> {len(misiones)}', est_subtitulo))

    doc.build(story, onFirstPage=lambda c, d: _generar_pie_pagina(c, d, 'Bitácora de Vuelos'), onLaterPages=lambda c, d: _generar_pie_pagina(c, d, 'Bitácora de Vuelos'))
    buffer.seek(0)
    return buffer.getvalue()


def generar_pdf_facturacion(piloto, registros, periodo='mensual', categoria='TODAS', total_periodo=0):
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer, pagesize=landscape(A4),
        leftMargin=16 * mm, rightMargin=16 * mm, topMargin=16 * mm, bottomMargin=20 * mm,
        title='Facturación y Ganancias', author='4 Nexus',
    )

    est_titulo, est_subtitulo, celda, celda_head = _estilos_comunes()
    story = []

    logo = _obtener_logo()
    nombre_piloto = f'{piloto.usuario.first_name} {piloto.usuario.last_name}'.strip() or 'Piloto'

    lineas_subtitulo = [
        f"<b>Piloto:</b> {_safe_str(nombre_piloto)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Licencia:</b> {_safe_str(piloto.numero_licencia_aeronautica or 'No registrada')}",
        f"<b>Generado:</b> {timezone.localtime().strftime('%d/%m/%Y %H:%M')} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Periodo:</b> {PERIODO_LABEL.get(periodo, periodo)} &nbsp;&nbsp;|&nbsp;&nbsp; <b>Categoría:</b> {_fmt_categoria(categoria)}"
    ]

    story.append(_construir_encabezado(logo, 'Facturación y Ganancias', lineas_subtitulo, est_titulo, est_subtitulo))
    story.append(Spacer(1, 10))

    encabezados = [
        Paragraph('FECHA', celda_head), Paragraph('CLIENTE', celda_head),
        Paragraph('SERVICIO', celda_head), Paragraph('HORAS', celda_head),
        Paragraph('MONTO', celda_head), Paragraph('ESTADO', celda_head),
    ]

    filas = [encabezados]
    for r in registros:
        try:
            filas.append([
                Paragraph(_fmt_fecha(r.get('fecha')), celda),
                Paragraph(_safe_str(r.get('cliente') or r.get('cliente_nombre') or 'Sin especificar'), celda),
                Paragraph(_fmt_categoria(r.get('categoria')), celda),
                Paragraph(_fmt_horas_simple(r.get('horas')), celda),
                Paragraph(_fmt_money(r.get('monto')), celda),
                Paragraph(ESTADO_LABEL.get(r.get('estado'), _safe_str(r.get('estado'), '—')), celda),
            ])
        except Exception as e:
            print(f"Error procesando fila de facturación: {e}")
            continue

    tabla = Table(filas, repeatRows=1, colWidths=[30 * mm, 65 * mm, 75 * mm, 30 * mm, 37 * mm, 30 * mm])
    tabla.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), COLOR_MARCA), ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('ALIGN', (3, 0), (4, -1), 'RIGHT'), ('ALIGN', (0, 0), (2, -1), 'LEFT'),
        ('ALIGN', (-1, 0), (-1, -1), 'CENTER'), ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'), ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_SUAVE]),
        ('LINEBELOW', (0, 0), (-1, -1), 0.5, COLOR_LINEA), ('LINEBELOW', (0, 0), (-1, 0), 1.5, COLOR_MARCA),
        ('LEFTPADDING', (0, 0), (-1, -1), 6), ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 8), ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
    ]))
    story.append(tabla)
    story.append(Spacer(1, 12))
    story.append(Paragraph(
        f'<b>Servicios registrados:</b> {len(registros)} &nbsp;&nbsp;|&nbsp;&nbsp; '
        f'<b>Total del periodo:</b> <font color="#0E5E6F">{_fmt_money(total_periodo)}</font>', est_subtitulo,
    ))

    doc.build(story, onFirstPage=lambda c, d: _generar_pie_pagina(c, d, 'Facturación y Ganancias'), onLaterPages=lambda c, d: _generar_pie_pagina(c, d, 'Facturación y Ganancias'))
    buffer.seek(0)
    return buffer.getvalue()