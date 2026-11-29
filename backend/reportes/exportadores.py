
import csv
import io
from abc import ABC, abstractmethod
from datetime import date, datetime
from decimal import Decimal
from xml.sax.saxutils import escape

from django.core.exceptions import ValidationError
from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

COLOR_MARCA = colors.HexColor('#0E5E6F')
COLOR_SUAVE = colors.HexColor('#F2F5F7')


def texto(valor):
    "Valor listo para mostrar a una persona (PDF)."
    if valor is None or valor == '':
        return '—'
    if isinstance(valor, Decimal):
        return f'L {valor:,.2f}'
    if isinstance(valor, datetime):
        return timezone.localtime(valor).strftime('%d/%m/%Y %H:%M')
    if isinstance(valor, date):
        return valor.strftime('%d/%m/%Y')
    return str(valor)


def texto_plano(valor):
    "Valor para hojas de cálculo (CSV): números sin 'L' ni comas de miles."
    if valor is None:
        return ''
    if isinstance(valor, Decimal):
        return f'{valor:.2f}'
    if isinstance(valor, (date, datetime)):
        return texto(valor)
    return str(valor)


def nombre_archivo(datos, extension):
    rango = f"-{datos['desde']:%Y%m%d}-{datos['hasta']:%Y%m%d}" if datos['desde'] else ''
    return f"reporte-{datos['clave']}{rango}.{extension}"


class Exportador(ABC):
    extension = ''
    content_type = ''

    @abstractmethod
    def exportar(self, datos):
        "Recibe el resultado de Reporte.generar() y devuelve los bytes del archivo."


class ExportadorCSV(Exportador):
    extension = 'csv'
    content_type = 'text/csv; charset=utf-8'

    def exportar(self, datos):
        salida = io.StringIO()
        escritor = csv.writer(salida)
        escritor.writerow([c['titulo'] for c in datos['columnas']])
        for fila in datos['filas']:
            escritor.writerow([texto_plano(fila.get(c['clave'])) for c in datos['columnas']])

        escritor.writerow([])
        for linea in datos['resumen']:
            escritor.writerow([linea['etiqueta'], texto_plano(linea['valor'])])

        # utf-8-sig agrega una marca al inicio para que Excel muestre bien las tildes
        return salida.getvalue().encode('utf-8-sig')


class ExportadorPDF(Exportador):
    extension = 'pdf'
    content_type = 'application/pdf'

    def exportar(self, datos):
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer, pagesize=landscape(A4),
            leftMargin=12 * mm, rightMargin=12 * mm, topMargin=12 * mm, bottomMargin=15 * mm,
            title=datos['titulo'], author='4 Nexus',
        )
        estilos = getSampleStyleSheet()
        titulo = ParagraphStyle('t', parent=estilos['Title'], textColor=COLOR_MARCA, alignment=0, fontSize=18)
        normal = ParagraphStyle('n', parent=estilos['Normal'], fontSize=9, leading=11)
        celda = ParagraphStyle('c', parent=normal, fontSize=8, leading=10)

        rango = (f"Del {texto(datos['desde'])} al {texto(datos['hasta'])}"
                 if datos['desde'] else f"Al {texto(datos['generado'])}")
        elementos = [
            Paragraph(f"4 NEXUS · {escape(datos['titulo'])}", titulo),
            Paragraph(f"{escape(datos['descripcion'])}<br/>{rango}", normal),
            Spacer(1, 5 * mm),
        ]

        # --- Resumen (tarjetas en una fila) ---
        if datos['resumen']:
            resumen = Table(
                [[Paragraph(f"<font size=7 color='#666666'>{escape(linea['etiqueta'])}</font><br/>"
                            f"<b>{escape(texto(linea['valor']))}</b>", normal)
                  for linea in datos['resumen'][i:i + 5]]
                 for i in range(0, len(datos['resumen']), 5)],
                hAlign='LEFT',
            )
            resumen.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, -1), COLOR_SUAVE),
                ('BOX', (0, 0), (-1, -1), 0.5, colors.lightgrey),
                ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.white),
                ('TOPPADDING', (0, 0), (-1, -1), 6),
                ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
            ]))
            elementos += [resumen, Spacer(1, 6 * mm)]

        # --- Tabla de datos ---
        if datos['filas']:
            encabezado = [c['titulo'] for c in datos['columnas']]
            cuerpo = [
                [Paragraph(escape(texto(fila.get(c['clave']))), celda) for c in datos['columnas']]
                for fila in datos['filas']
            ]
            tabla = Table([encabezado, *cuerpo], repeatRows=1)
            tabla.setStyle(TableStyle([
                ('BACKGROUND', (0, 0), (-1, 0), COLOR_MARCA),
                ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                ('FONTSIZE', (0, 0), (-1, 0), 8),
                ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, COLOR_SUAVE]),
                ('LINEBELOW', (0, -1), (-1, -1), 0.5, colors.lightgrey),
            ]))
            elementos.append(tabla)
        else:
            elementos.append(Paragraph('No hay registros en este periodo.', normal))

        def pie(canvas, documento):
            canvas.saveState()
            canvas.setFont('Helvetica', 7)
            canvas.setFillColor(colors.grey)
            canvas.drawString(12 * mm, 8 * mm, f"Generado el {texto(datos['generado'])}")
            canvas.drawRightString(landscape(A4)[0] - 12 * mm, 8 * mm, f'Página {documento.page}')
            canvas.restoreState()

        doc.build(elementos, onFirstPage=pie, onLaterPages=pie)
        return buffer.getvalue()


EXPORTADORES = {
    ExportadorPDF.extension: ExportadorPDF(),
    ExportadorCSV.extension: ExportadorCSV(),
}


def obtener_exportador(formato):
    try:
        return EXPORTADORES[formato]
    except KeyError:
        raise ValidationError(f'Formato no soportado: {formato}.')
