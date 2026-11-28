from django.contrib import admin

from .models import Alquiler, TarifaAlquiler


@admin.register(TarifaAlquiler)
class TarifaAlquilerAdmin(admin.ModelAdmin):
    list_display = ('variante', 'precio_dia', 'activa')
    list_filter = ('activa',)
    list_editable = ('precio_dia', 'activa')
    search_fields = ('variante__sku', 'variante__producto__nombre')
    autocomplete_fields = ('variante',)


@admin.register(Alquiler)
class AlquilerAdmin(admin.ModelAdmin):
    list_display = ('id', 'cliente', 'variante', 'fecha_inicio', 'fecha_fin', 'estado', 'unidad')
    list_filter = ('estado',)
    search_fields = ('cliente__email', 'variante__sku')
    date_hierarchy = 'fecha_inicio'
    readonly_fields = ('cliente', 'variante', 'direccion', 'precio_dia', 'pedido',
                       'pedido_cargos', 'fecha_entrega', 'fecha_devolucion', 'fecha_creacion')

    def has_add_permission(self, request):
        return False   # se crean desde la tienda, pagando