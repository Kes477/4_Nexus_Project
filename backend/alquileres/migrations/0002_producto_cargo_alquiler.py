from decimal import Decimal

from django.db import migrations

SKU = 'CARGO-ALQUILER'


def crear_producto(apps, schema_editor):
    Categoria = apps.get_model('catalogo', 'Categoria')
    Producto = apps.get_model('catalogo', 'Producto')
    Variante = apps.get_model('catalogo', 'Variante')

    categoria, _ = Categoria.objects.get_or_create(nombre='Servicios técnicos')
    producto, _ = Producto.objects.get_or_create(
        nombre='Cargo por alquiler',
        tipo_producto='SERVICIO',
        defaults={
            'categoria': categoria,
            'descripcion': 'Retraso en la devolución o daños de un dron alquilado.',
            'activo': False,   # interno: no aparece en el catálogo
        },
    )
    Variante.objects.get_or_create(
        sku=SKU, defaults={'producto': producto, 'precio': Decimal('1.00')}
    )


def borrar_producto(apps, schema_editor):
    Variante = apps.get_model('catalogo', 'Variante')
    Variante.objects.filter(sku=SKU, detalles_pedido__isnull=True).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('alquileres', '0001_initial'),
        ('catalogo', '0007_remove_resenia_resenia_unica_por_cliente_producto_and_more'),
    ]

    operations = [
        migrations.RunPython(crear_producto, borrar_producto),
    ]
