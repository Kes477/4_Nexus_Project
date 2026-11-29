from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.urls import reverse
from rest_framework.test import APITestCase

from catalogo.models import (
    Categoria, Producto, Articulo, Variante
)

from inventario.models import (
    Almacen, Inventario, MovimientoInventario, EstadoDron
)


class PersistenciaInventarioTests(APITestCase):

    @classmethod
    def setUpTestData(cls):

        Usuario = get_user_model()

        cls.usuario = Usuario(
            **{
                Usuario.USERNAME_FIELD:
                'persistencia.inventario@nexus.local'
            }
        )

        cls.usuario.estado_cuenta = Usuario.EstadoCuenta.ACTIVA
        cls.usuario.is_staff = False
        cls.usuario.is_superuser = False
        cls.usuario.set_unusable_password()
        cls.usuario.save()

        cls.categoria = Categoria.objects.create(
            nombre='Categoria de prueba'
        )

        cls.producto = Producto.objects.create(
            categoria=cls.categoria,
            nombre='Dron de prueba',
            tipo_producto=Producto.Tipo.ARTICULO,
            activo=True
        )

        Articulo.objects.create(
            producto=cls.producto,
            marca='Nexus',
            modelo='TEST-01'
        )

        cls.variante = Variante.objects.create(
            producto=cls.producto,
            sku='PERSISTENCIA-001',
            precio=Decimal('15000.00')
        )

        cls.almacen = Almacen.objects.create(
            nombre='Almacen de prueba',
            direccion='Direccion de prueba',
            activo=True
        )

    def asignar_permisos(self, *codigos):

        permisos = Permission.objects.filter(
            content_type__app_label='inventario',
            codename__in=codigos
        )

        self.assertEqual(
            permisos.count(),
            len(codigos)
        )

        self.usuario.user_permissions.set(permisos)

        usuario = get_user_model().objects.get(
            pk=self.usuario.pk
        )

        self.client.force_authenticate(user=usuario)

    def crear_existencia(self, cantidad=0):

        return Inventario.objects.create(
            almacen=self.almacen,
            variante=self.variante,
            cantidad_disponible=cantidad,
            cantidad_reservada=0
        )

    def comprobar_saldo(self, existencia, disponible):

        existencia.refresh_from_db()

        self.assertEqual(
            existencia.cantidad_disponible,
            disponible
        )

        self.assertEqual(
            existencia.cantidad_reservada,
            0
        )

    def test_registrar_almacen(self):

        self.asignar_permisos(
            'view_almacen',
            'add_almacen'
        )

        respuesta = self.client.post(
            reverse('almacen-list'),
            {
                'nombre': 'Almacen nuevo',
                'direccion': 'Nueva direccion',
                'activo': True
            },
            format='json'
        )

        self.assertEqual(
            respuesta.status_code, 201, respuesta.data
        )

        almacen = Almacen.objects.get(
            nombre='Almacen nuevo'
        )

        self.assertTrue(almacen.activo)
        self.assertEqual(
            almacen.direccion,
            'Nueva direccion'
        )

    def test_editar_almacen(self):

        self.asignar_permisos(
            'view_almacen',
            'change_almacen'
        )

        respuesta = self.client.patch(
            reverse(
                'almacen-detail',
                args=[self.almacen.pk]
            ),
            {'activo': False},
            format='json'
        )

        self.assertEqual(
            respuesta.status_code, 200, respuesta.data
        )

        self.almacen.refresh_from_db()
        self.assertFalse(self.almacen.activo)

    def test_registrar_existencia(self):

        self.asignar_permisos(
            'view_inventario',
            'view_almacen',
            'add_inventario'
        )

        respuesta = self.client.post(
            reverse('inventario-list'),
            {
                'almacen': self.almacen.pk,
                'variante': self.variante.pk,
                'ubicacion_pasillo': 'A-01'
            },
            format='json'
        )

        self.assertEqual(
            respuesta.status_code, 201, respuesta.data
        )

        existencia = Inventario.objects.get(
            almacen=self.almacen,
            variante=self.variante
        )

        self.comprobar_saldo(existencia, 0)

        self.assertEqual(
            existencia.ubicacion_pasillo,
            'A-01'
        )

        self.assertFalse(
            existencia.movimientos.exists()
        )

    def test_entradas_ajustes_y_kardex(self):

        existencia = self.crear_existencia()

        self.asignar_permisos(
            'view_inventario',
            'registrar_entrada',
            'ajustar_inventario',
            'view_movimientoinventario'
        )

        operaciones = (
            ('entrada', 'cantidad', 20, 20, 20),
            ('entrada', 'cantidad', 10, 30, 10),
            ('ajuste', 'conteo_real', 28, 28, -2),
            ('ajuste', 'conteo_real', 29, 29, 1),
        )

        for numero, operacion in enumerate(operaciones, 1):

            accion, campo, valor, saldo, diferencia = operacion

            motivo = 'Movimiento de prueba ' + str(numero)

            respuesta = self.client.post(
                reverse(
                    'inventario-' + accion,
                    args=[existencia.pk]
                ),
                {
                    campo: valor,
                    'motivo': motivo
                },
                format='json'
            )

            self.assertEqual(
                respuesta.status_code, 200, respuesta.data
            )

            self.comprobar_saldo(existencia, saldo)

            movimiento = MovimientoInventario.objects.get(
                inventario=existencia,
                motivo=motivo
            )

            self.assertEqual(
                movimiento.cantidad,
                diferencia
            )

            self.assertEqual(
                movimiento.tipo,
                accion.upper()
            )

            self.assertEqual(
                movimiento.usuario_id,
                self.usuario.pk
            )

            self.assertEqual(
                existencia.movimientos.count(),
                numero
            )

        respuesta = self.client.get(
            reverse('movimiento-list')
        )

        self.assertEqual(respuesta.status_code, 200)

        datos = respuesta.data

        if isinstance(datos, dict):
            datos = datos['results']

        self.assertEqual(len(datos), 4)

        self.comprobar_saldo(existencia, 29)

    def test_ajuste_denegado_no_modifica_datos(self):

        existencia = self.crear_existencia(29)

        self.asignar_permisos(
            'view_inventario',
            'registrar_entrada'
        )

        respuesta = self.client.post(
            reverse(
                'inventario-ajuste',
                args=[existencia.pk]
            ),
            {
                'conteo_real': 100,
                'motivo': 'Ajuste no autorizado'
            },
            format='json'
        )

        self.assertEqual(respuesta.status_code, 403)

        self.comprobar_saldo(existencia, 29)

        self.assertFalse(
            existencia.movimientos.exists()
        )

    def test_modificacion_directa_no_altera_saldo(self):

        existencia = self.crear_existencia(29)

        self.usuario.is_superuser = True
        self.usuario.save(
            update_fields=['is_superuser']
        )

        self.client.force_authenticate(
            user=self.usuario
        )

        respuesta = self.client.patch(
            reverse(
                'inventario-detail',
                args=[existencia.pk]
            ),
            {'cantidad_disponible': 999},
            format='json'
        )

        self.assertIn(
            respuesta.status_code,
            (403, 405)
        )

        self.comprobar_saldo(existencia, 29)

        self.assertFalse(
            existencia.movimientos.exists()
        )

    def test_almacen_inactivo_bloquea_movimientos(self):

        existencia = self.crear_existencia(29)

        self.almacen.activo = False
        self.almacen.save(update_fields=['activo'])

        self.asignar_permisos(
            'view_inventario',
            'registrar_entrada',
            'ajustar_inventario'
        )

        operaciones = (
            ('entrada', {'cantidad': 5}),
            ('ajuste', {'conteo_real': 20}),
        )

        for accion, datos in operaciones:

            with self.subTest(accion=accion):

                datos['motivo'] = 'Almacen inactivo'

                respuesta = self.client.post(
                    reverse(
                        'inventario-' + accion,
                        args=[existencia.pk]
                    ),
                    datos,
                    format='json'
                )

                self.assertEqual(
                    respuesta.status_code,
                    400
                )

                self.comprobar_saldo(existencia, 29)

                self.assertFalse(
                    existencia.movimientos.exists()
                )

    def test_cambio_estado_dron(self):

        existencia = self.crear_existencia(1)

        dron = EstadoDron.objects.create(
            inventario=existencia,
            estado='DISPONIBLE'
        )

        self.asignar_permisos(
            'view_estadodron',
            'change_estadodron'
        )

        respuesta = self.client.patch(
            reverse(
                'estado-dron-detail',
                args=[dron.pk]
            ),
            {'estado': 'EN_MANTENIMIENTO'},
            format='json'
        )

        self.assertEqual(
            respuesta.status_code, 200, respuesta.data
        )

        dron.refresh_from_db()

        self.assertEqual(
            dron.estado,
            'EN_MANTENIMIENTO'
        )

        self.asignar_permisos('view_estadodron')

        respuesta = self.client.patch(
            reverse(
                'estado-dron-detail',
                args=[dron.pk]
            ),
            {'estado': 'DISPONIBLE'},
            format='json'
        )

        self.assertEqual(respuesta.status_code, 403)

        dron.refresh_from_db()

        self.assertEqual(
            dron.estado,
            'EN_MANTENIMIENTO'
        )
