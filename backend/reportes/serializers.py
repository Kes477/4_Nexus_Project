from rest_framework  import serializers

from .exportadores import EXPORTADORES

class ParametrosReporteSerializer(serializers.Serializer):
    "Valida ?desde=AAAA-MM-DD&hasta=AAAA-MM-DD&formato=json|pdf|csv"
    desde = serializers.DateField(required=False)
    hasta = serializers.DateField(required=False)
    formato = serializers.ChoiceField(choices=['json', *EXPORTADORES], default='json')

    def validate(self, datos):
        if datos.get('desde') and datos.get('hasta') and datos['desde'] > datos['hasta']:
            raise serializers.ValidationError('La fecha inicial no puede ser posterior a la final.')
        return datos