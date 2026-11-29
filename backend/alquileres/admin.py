from django import forms
from django.contrib import admin, messages
from django.contrib.admin import helpers
from django.core.exceptions import ValidationError
from django.shortcuts import render

from .models import Alquiler, TarifaAlquiler
from .servicios import entregar_alquiler, recibir_alquiler


@admin.register(TarifaAlquiler)
class TarifaAlquilerAdmin(admin.ModelAdmin):
    list_display = ('variante', 'precio_dia', 'activa')
    list_filter = ('activa',)
    list_editable = ('precio_dia', 'activa')
    search_fields = ('variante__sku', 'variante__producto__nombre')
    autocomplete_fields = ('variante',)


class DanosForm(forms.Form):
    "Formulario intermedio de la acción 'Recibir con daños'."
    monto = forms.DecimalField(
        label='Cargo por daños (L)', min_value=0, max_digits=12, decimal_places=2, initial=0,
    )
    detalle = forms.CharField(
        label='Descripción de los daños', widget=forms.Textarea(attrs={'rows': 3}),
    )


@admin.register(Alquiler)
class AlquilerAdmin(admin.ModelAdmin):
    list_display = ('id', 'cliente', 'variante', 'fecha_inicio', 'fecha_fin', 'estado', 'unidad', 'pedido_cargos')
    list_filter = ('estado',)
    search_fields = ('cliente__email', 'variante__sku')
    date_hierarchy = 'fecha_inicio'
    readonly_fields = ('cliente', 'variante', 'direccion', 'precio_dia', 'pedido', 'unidad',
                       'pedido_cargos', 'fecha_entrega', 'fecha_devolucion', 'fecha_creacion')
    actions = ['entregar', 'recibir', 'recibir_con_danos']

    def has_add_permission(self, request):
        return False   # se crean desde la tienda, pagando

    def _aplicar(self, request, queryset, accion, texto_exito):
        "Aplica la acción a cada alquiler; los que no se pueden se reportan sin detener a los demás."
        hechos = 0
        for alquiler in queryset:
            try:
                accion(alquiler)
                hechos += 1
            except ValidationError as error:
                self.message_user(request, f'Alquiler #{alquiler.pk}: {error.messages[0]}', messages.WARNING)
        if hechos:
            self.message_user(request, f'{hechos} alquiler(es) {texto_exito}.', messages.SUCCESS)

    @admin.action(description='1. Entregar al cliente (asigna un dron de la flota)')
    def entregar(self, request, queryset):
        self._aplicar(request, queryset, lambda a: entregar_alquiler(a, usuario=request.user), 'entregado(s)')

    @admin.action(description='2. Recibir en buen estado (cobra el retraso, si lo hay)')
    def recibir(self, request, queryset):
        self._aplicar(request, queryset, lambda a: recibir_alquiler(a, usuario=request.user), 'recibido(s)')

    @admin.action(description='2. Recibir con daños (cobra daños y manda el dron a mantenimiento)')
    def recibir_con_danos(self, request, queryset):
        # Primera vez: muestra el formulario. Al enviarlo (botón "aplicar"): ejecuta.
        form = DanosForm(request.POST if 'aplicar' in request.POST else None)
        if form.is_bound and form.is_valid():
            datos = form.cleaned_data
            self._aplicar(
                request, queryset,
                lambda a: recibir_alquiler(
                    a, usuario=request.user, cargo_danos=datos['monto'],
                    con_danos=True, observaciones=datos['detalle'],
                ),
                'recibido(s) con daños',
            )
            return None   # vuelve a la lista

        return render(request, 'admin/alquileres/recibir_con_danos.html', {
            **self.admin_site.each_context(request),
            'title': 'Recibir alquiler con daños',
            'form': form,
            'alquileres': queryset,
            'action_checkbox_name': helpers.ACTION_CHECKBOX_NAME,
            'opts': self.model._meta,
        })
