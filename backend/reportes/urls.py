from django.urls import path

from .views import ListaReportesView, ReporteView

urlpatterns = [
    path('', ListaReportesView.as_view(), name='reporte-lista'),
    path('<slug:clave>/', ReporteView.as_view(), name='reporte-detalle'),
]
