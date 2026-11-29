"""
PATRÓN OBSERVER (señales de Django)

ventas avisa "se pagó un pedido" o "se canceló un pedido" sin saber quién escucha.
Los módulos interesados (suscripciones, alquileres) se suscriben en su apps.py.

DIP: ventas no depende de esos módulos.
OCP: agregar otro oyente no obliga a modificar ventas.
"""
from django.dispatch import Signal

pedido_pagado = Signal()      # se envía con: pedido
pedido_cancelado = Signal()   # se envía con: pedido