from .models import Alquiler


def al_pagar_pedido(sender, pedido, **kwargs):
    "Pagado -> el dron queda reservado para esas fechas."
    Alquiler.objects.filter(pedido=pedido, estado=Alquiler.Estado.PENDIENTE) \
        .update(estado=Alquiler.Estado.RESERVADO)


def al_cancelar_pedido(sender, pedido, **kwargs):
    "El cliente canceló sin pagar -> las fechas quedan libres."
    Alquiler.objects.filter(pedido=pedido, estado=Alquiler.Estado.PENDIENTE) \
        .update(estado=Alquiler.Estado.CANCELADO)