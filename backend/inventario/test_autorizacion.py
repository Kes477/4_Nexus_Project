from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission, Group
from django.urls import reverse
from rest_framework.test import APITestCase


class AutorizacionInventarioTests(APITestCase):

    recursos = (
        ('view_almacen', 'almacen-list'),
        ('view_inventario', 'inventario-list'),
        ('view_movimientoinventario', 'movimiento-list'),
        ('view_estadodron', 'estado-dron-list'),
    )

    @classmethod
    def setUpTestData(cls):
        Usuario = get_user_model()

        cls.usuario = Usuario(
            **{
                Usuario.USERNAME_FIELD:
                'autorizacion.inventario@nexus.local'
            }
        )

        cls.usuario.is_active = True
        cls.usuario.is_staff = False
        cls.usuario.is_superuser = False
        cls.usuario.set_unusable_password()
        cls.usuario.save()

        cls.rol = Group.objects.create(
            name='Rol temporal de inventario'
        )

    def autenticar(self):
        usuario = get_user_model().objects.get(
            pk=self.usuario.pk
        )
        self.client.force_authenticate(user=usuario)

    def obtener_permiso(self, codigo):
        return Permission.objects.get(
            content_type__app_label='inventario',
            codename=codigo
        )

    def asignar_permisos(self, codigos):
        permisos = [
            self.obtener_permiso(codigo)
            for codigo in codigos
        ]

        self.usuario.user_permissions.set(permisos)
        self.autenticar()

    def test_usuario_sin_permisos(self):
        self.autenticar()

        for codigo, ruta in self.recursos:
            with self.subTest(recurso=ruta):
                respuesta = self.client.get(reverse(ruta))
                self.assertEqual(respuesta.status_code, 403)

    def test_consultas_independientes(self):
        for codigo, ruta in self.recursos:

            self.asignar_permisos([codigo])

            for otro_codigo, otra_ruta in self.recursos:

                with self.subTest(
                    permiso=codigo,
                    recurso=otra_ruta
                ):
                    esperado = (
                        200 if codigo == otro_codigo else 403
                    )

                    respuesta = self.client.get(
                        reverse(otra_ruta)
                    )

                    self.assertEqual(
                        respuesta.status_code,
                        esperado
                    )

    def test_consultas_con_todos_los_permisos(self):
        self.asignar_permisos([
            codigo for codigo, ruta in self.recursos
        ])

        for codigo, ruta in self.recursos:
            with self.subTest(recurso=ruta):
                respuesta = self.client.get(reverse(ruta))
                self.assertEqual(respuesta.status_code, 200)

    def test_permisos_heredados_del_rol(self):
        permiso = self.obtener_permiso('view_inventario')

        self.rol.permissions.set([permiso])
        self.usuario.groups.add(self.rol)

        self.autenticar()

        for codigo, ruta in self.recursos:
            with self.subTest(recurso=ruta):

                esperado = (
                    200 if codigo == 'view_inventario'
                    else 403
                )

                respuesta = self.client.get(reverse(ruta))

                self.assertEqual(
                    respuesta.status_code,
                    esperado
                )

    def test_revocacion_de_permiso(self):
        self.asignar_permisos(['view_inventario'])

        ruta = reverse('inventario-list')

        self.assertEqual(
            self.client.get(ruta).status_code,
            200
        )

        self.asignar_permisos([])

        self.assertEqual(
            self.client.get(ruta).status_code,
            403
        )

    def test_usuario_no_autenticado(self):
        self.client.force_authenticate(user=None)

        for codigo, ruta in self.recursos:
            with self.subTest(recurso=ruta):

                respuesta = self.client.get(reverse(ruta))

                self.assertIn(
                    respuesta.status_code,
                    (401, 403)
                )

    def test_usuario_inactivo(self):
        self.asignar_permisos([
            codigo for codigo, ruta in self.recursos
        ])

        self.usuario.estado_cuenta = 'I'
        self.usuario.save(
            update_fields=['estado_cuenta', 'is_active']
        )
        self.usuario.refresh_from_db()
        self.assertFalse(self.usuario.is_active)

        self.autenticar()

        for codigo, ruta in self.recursos:
            with self.subTest(recurso=ruta):

                respuesta = self.client.get(reverse(ruta))

                self.assertIn(
                    respuesta.status_code,
                    (401, 403)
                )


    def operaciones_escritura(self):
        return (
            (
                'add_almacen',
                'post',
                reverse('almacen-list')
            ),
            (
                'change_almacen',
                'patch',
                reverse('almacen-detail', args=[1])
            ),
            (
                'add_inventario',
                'post',
                reverse('inventario-list')
            ),
            (
                'registrar_entrada',
                'post',
                reverse('inventario-entrada', args=[1])
            ),
            (
                'ajustar_inventario',
                'post',
                reverse('inventario-ajuste', args=[1])
            ),
            (
                'change_estadodron',
                'patch',
                reverse('estado-dron-detail', args=[1])
            ),
        )

    def test_escrituras_sin_permisos(self):
        self.autenticar()

        for codigo, metodo, ruta in self.operaciones_escritura():
            with self.subTest(permiso=codigo):

                respuesta = getattr(self.client, metodo)(
                    ruta, {}, format='json'
                )

                self.assertEqual(
                    respuesta.status_code,
                    403
                )

    def test_escrituras_con_permisos_solo_consulta(self):
        self.asignar_permisos([
            codigo for codigo, ruta in self.recursos
        ])

        for codigo, metodo, ruta in self.operaciones_escritura():
            with self.subTest(permiso=codigo):

                respuesta = getattr(self.client, metodo)(
                    ruta, {}, format='json'
                )

                self.assertEqual(
                    respuesta.status_code,
                    403
                )

    dependencias_escritura = {
        'add_almacen': (
            'view_almacen',
            'add_almacen',
        ),
        'change_almacen': (
            'view_almacen',
            'change_almacen',
        ),
        'add_inventario': (
            'view_inventario',
            'view_almacen',
            'add_inventario',
        ),
        'registrar_entrada': (
            'view_inventario',
            'registrar_entrada',
        ),
        'ajustar_inventario': (
            'view_inventario',
            'ajustar_inventario',
        ),
        'change_estadodron': (
            'view_estadodron',
            'change_estadodron',
        ),
    }

    def test_escritura_sin_permiso_de_consulta(self):

        for codigo, metodo, ruta in self.operaciones_escritura():

            with self.subTest(permiso=codigo):

                self.asignar_permisos([codigo])

                respuesta = getattr(self.client, metodo)(
                    ruta, {}, format='json'
                )

                self.assertEqual(
                    respuesta.status_code,
                    403
                )

    def test_permisos_escritura_independientes(self):

        operaciones = self.operaciones_escritura()

        for codigo, metodo, ruta in operaciones:

            requeridos = self.dependencias_escritura[codigo]

            self.asignar_permisos(requeridos)

            for otro, otro_metodo, otra_ruta in operaciones:

                with self.subTest(
                    permiso=codigo,
                    operacion=otro
                ):

                    respuesta = getattr(
                        self.client,
                        otro_metodo
                    )(
                        otra_ruta,
                        {},
                        format='json'
                    )

                    if codigo == otro:

                        self.assertIn(
                            respuesta.status_code,
                            (400, 404)
                        )

                    else:

                        self.assertEqual(
                            respuesta.status_code,
                            403
                        )

    def test_dependencias_obligatorias_de_escritura(self):

        for codigo, metodo, ruta in self.operaciones_escritura():

            requeridos = self.dependencias_escritura[codigo]

            for faltante in requeridos:

                with self.subTest(
                    operacion=codigo,
                    permiso_faltante=faltante
                ):

                    permisos = [
                        permiso
                        for permiso in requeridos
                        if permiso != faltante
                    ]

                    self.asignar_permisos(permisos)

                    respuesta = getattr(self.client, metodo)(
                        ruta, {}, format='json'
                    )

                    self.assertEqual(
                        respuesta.status_code,
                        403
                    )

    def test_consulta_variantes_disponibles(self):

        ruta = reverse('inventario-variantes-disponibles')

        combinaciones = (
            ([], 403),
            (['view_inventario'], 403),
            (['add_inventario'], 403),
            (['view_inventario', 'add_inventario'], 200),
        )

        for permisos, esperado in combinaciones:

            with self.subTest(permisos=permisos):

                self.asignar_permisos(permisos)

                respuesta = self.client.get(ruta)

                self.assertEqual(
                    respuesta.status_code,
                    esperado
                )

    def test_proteccion_modificacion_directa(self):

        self.usuario.is_superuser = True
        self.usuario.save(
            update_fields=['is_superuser']
        )

        self.autenticar()

        respuesta = self.client.patch(
            reverse('inventario-detail', args=[1]),
            {'cantidad_disponible': 999},
            format='json'
        )

        self.assertIn(
            respuesta.status_code,
            (403, 405)
        )

    def test_autenticacion_jwt(self):

        from rest_framework_simplejwt.tokens import AccessToken

        self.asignar_permisos(['view_inventario'])

        self.client.force_authenticate(user=None)

        usuario = get_user_model().objects.get(
            pk=self.usuario.pk
        )

        token = str(AccessToken.for_user(usuario))

        self.client.credentials(
            HTTP_AUTHORIZATION='Bearer ' + token
        )

        ruta = reverse('inventario-list')

        self.assertEqual(
            self.client.get(ruta).status_code,
            200
        )

        estado_inactivo = next(
            valor
            for valor, etiqueta in usuario.EstadoCuenta.choices
            if valor != usuario.EstadoCuenta.ACTIVA
        )

        usuario.estado_cuenta = estado_inactivo

        usuario.save(
            update_fields=['estado_cuenta', 'is_active']
        )

        usuario.refresh_from_db()

        self.assertFalse(usuario.is_active)

        self.assertIn(
            self.client.get(ruta).status_code,
            (401, 403)
        )
