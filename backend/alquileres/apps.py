from django.apps import AppConfig


class AlquileresConfig(AppConfig):
    name = 'alquileres'

    def ready(self):
        from ventas.senales import pedido_cancelado, pedido_pagado
        from .receptores import al_cancelar_pedido, al_pagar_pedido

        pedido_pagado.connect(al_pagar_pedido, dispatch_uid='alquileres_al_pagar')
        pedido_cancelado.connect(al_cancelar_pedido, dispatch_uid='alquileres_al_cancelar')