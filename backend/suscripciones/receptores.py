from .servicios import activar_suscripciones


def al_pagar_pedido(sender, pedido, **kwargs):
    activar_suscripciones(pedido)