from django.http import Http404, HttpResponse
from rest_framework.response import Response
from rest_framework.views import APIView

from .definiciones import REPORTES
from .exportadores import nombre_archivo, obtener_exportador
from .permisos import EsAdministrador
from .serializers import ParametrosReporteSerializer


class ListaReportesView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request):
        return Response([
            {'clave': r.clave, 'titulo': r.titulo, 'descripcion': r.descripcion, 'usa_fechas': r.usa_fechas}
            for r in REPORTES.values()
        ])


class ReporteView(APIView):
    permission_classes = [EsAdministrador]

    def get(self, request, clave):
        clase = REPORTES.get(clave)
        if clase is None:
            raise Http404('Ese reporte no existe.')

        parametros = ParametrosReporteSerializer(data=request.query_params)
        parametros.is_valid(raise_exception=True)
        datos = clase(parametros.validated_data.get('desde'),
                      parametros.validated_data.get('hasta')).generar()

        formato = parametros.validated_data['formato']
        if formato == 'json':
            return Response(datos)       # DRF convierte Decimal y fechas a texto

        exportador = obtener_exportador(formato)
        respuesta = HttpResponse(exportador.exportar(datos), content_type=exportador.content_type)
        respuesta['Content-Disposition'] = f'attachment; filename="{nombre_archivo(datos, exportador.extension)}"'
        return respuesta
