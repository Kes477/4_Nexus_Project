from abc import ABC, abstractmethod
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.utils import timezone


class Reporte(ABC):
    clave = ''            # para la URL: /api/reportes/<clave>/
    titulo = ''
    descripcion = ''
    usa_fechas = True     
    columnas = []         

    def __init__(self, desde=None, hasta=None):
        hoy = timezone.localdate()
        self.hasta = hasta or hoy
        self.desde = desde or self.hasta.replace(day=1)   # el mes en curso
        if self.desde > self.hasta:
            raise ValidationError('La fecha inicial no puede ser posterior a la final.')

    def generar(self):
        filas = list(self.obtener_filas())
        primera = filas[0] if filas else {}
        return {
            'clave': self.clave,
            'titulo': self.titulo,
            'descripcion': self.descripcion,
            'desde': self.desde if self.usa_fechas else None,
            'hasta': self.hasta if self.usa_fechas else None,
            'generado': timezone.now(),
            # 'dinero' le dice al frontend qué valores mostrar como "L 1,234.00"
            'columnas': [
                {'clave': clave, 'titulo': titulo, 'dinero': isinstance(primera.get(clave), Decimal)}
                for clave, titulo in self.columnas
            ],
            'filas': filas,
            'resumen': [
                {'etiqueta': etiqueta, 'valor': valor, 'dinero': isinstance(valor, Decimal)}
                for etiqueta, valor in self.resumir(filas)
            ],
        }

   
    @abstractmethod
    def obtener_filas(self):
        "Devuelve (o va entregando) diccionarios con las claves de `columnas`."

    def resumir(self, filas):
        "Lista de (etiqueta, valor). Por defecto solo cuenta los registros."
        return [('Registros', len(filas))]
