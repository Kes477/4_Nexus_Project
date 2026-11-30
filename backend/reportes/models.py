from django.db import models

class PermisosReporte(models.Model):
    class Meta:
        managed = False
        default_permissions = ()
        permissions = [
            ("consultar_reportes", "Puede consultar reportes"),
            ("exportar_reportes", "Puede exportar reportes"),
        ]
