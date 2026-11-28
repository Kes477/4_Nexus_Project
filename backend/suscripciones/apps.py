from django.apps import AppConfig


class SuscripcionesConfig(AppConfig):
    name = 'suscripciones'

    def ready(self):
        from ventas.senales import pedido_pagado
        from .receptores import al_pagar_pedido

        pedido_pagado.connect(al_pagar_pedido, dispatch_uid='suscripciones_al_pagar')