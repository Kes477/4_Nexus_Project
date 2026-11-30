from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.urls import reverse
from rest_framework.test import APITestCase

from .models import Categoria, Producto
from .tests import crear_dron


class AutorizacionCatalogoTests(APITestCase):

    @classmethod
    def setUpTestData(cls):
        Usuario = get_user_model()

        cls.usuario = Usuario(
            email="autorizacion.catalogo@nexus.local",
            no_identificacion="TEST-CATALOGO-001",
            first_name="Usuario",
            last_name="Prueba",
            estado_cuenta=Usuario.EstadoCuenta.ACTIVA,
            is_staff=False,
            is_superuser=False
        )

        cls.usuario.set_unusable_password()
        cls.usuario.save()

        cls.categoria = Categoria.objects.create(
            nombre="Categoria de prueba"
        )

        cls.producto, _ = crear_dron(
            cls.categoria,
            "Dron de prueba",
            ["15000.00"]
        )

        cls.categorias = reverse("admin-categoria-list")
        cls.productos = reverse("admin-producto-list")

        cls.detalle_categoria = reverse(
            "admin-categoria-detail",
            args=[cls.categoria.pk]
        )

        cls.detalle_producto = reverse(
            "admin-producto-detail",
            args=[cls.producto.pk]
        )

        cls.imagenes = reverse(
            "admin-producto-subir-imagen"
        )

    def permisos(self, *codigos):
        permisos = Permission.objects.filter(
            content_type__app_label="catalogo",
            codename__in=codigos
        )

        self.assertEqual(
            permisos.count(),
            len(codigos)
        )

        return permisos

    def autenticar(self):
        usuario = get_user_model().objects.get(
            pk=self.usuario.pk
        )

        self.client.force_authenticate(user=usuario)

    def asignar(self, *codigos):
        self.usuario.user_permissions.set(
            self.permisos(*codigos)
        )
        self.autenticar()

    def comprobar(self, metodo, url, esperado, datos=None):
        peticion = getattr(self.client, metodo)

        if datos is None:
            respuesta = peticion(url)
        else:
            respuesta = peticion(
                url, datos, format="json"
            )

        self.assertEqual(
            respuesta.status_code,
            esperado,
            respuesta.data
        )

        return respuesta

    def comprobar_escrituras_denegadas(self):
        for lista, detalle in (
            (self.categorias, self.detalle_categoria),
            (self.productos, self.detalle_producto)
        ):
            self.comprobar("post", lista, 403, {})
            self.comprobar("put", detalle, 403, {})
            self.comprobar("patch", detalle, 403, {})
            self.comprobar("delete", detalle, 403)

        self.comprobar("post", self.imagenes, 403, {})

    def test_01_catalogo_publico(self):
        self.comprobar(
            "get", reverse("categoria-list"), 200
        )
        self.comprobar(
            "get", reverse("producto-list"), 200
        )

    def test_02_usuario_anonimo(self):
        for url in (self.categorias, self.productos):
            self.assertIn(
                self.client.get(url).status_code,
                (401, 403)
            )

    def test_03_usuario_sin_permisos(self):
        self.asignar()

        self.comprobar("get", self.categorias, 403)
        self.comprobar("get", self.productos, 403)

        self.comprobar_escrituras_denegadas()

    def test_04_consulta_independiente_categorias(self):
        self.asignar("view_categoria")

        self.comprobar("get", self.categorias, 200)
        self.comprobar("get", self.detalle_categoria, 200)
        self.comprobar("get", self.productos, 403)

    def test_05_consulta_independiente_productos(self):
        self.asignar("view_producto")

        self.comprobar("get", self.productos, 200)
        self.comprobar("get", self.detalle_producto, 200)
        self.comprobar("get", self.categorias, 403)

    def test_06_solo_lectura(self):
        self.asignar(
            "view_categoria",
            "view_producto"
        )

        self.comprobar_escrituras_denegadas()

    def test_07_escritura_sin_consulta(self):
        self.asignar(
            "add_categoria",
            "change_categoria",
            "delete_categoria",
            "add_producto",
            "change_producto",
            "delete_producto"
        )

        self.comprobar_escrituras_denegadas()

    def test_08_crear_categoria(self):
        self.asignar(
            "view_categoria",
            "add_categoria"
        )

        self.comprobar(
            "post",
            self.categorias,
            201,
            {"nombre": "Categoria nueva"}
        )

        self.assertTrue(
            Categoria.objects.filter(
                nombre="Categoria nueva"
            ).exists()
        )

        self.comprobar(
            "patch", self.detalle_categoria, 403, {}
        )

    def test_09_editar_categoria(self):
        self.asignar(
            "view_categoria",
            "change_categoria"
        )

        self.comprobar(
            "patch",
            self.detalle_categoria,
            200,
            {"nombre": "Categoria modificada"}
        )

        self.categoria.refresh_from_db()

        self.assertEqual(
            self.categoria.nombre,
            "Categoria modificada"
        )

    def test_10_eliminar_categoria(self):
        categoria = Categoria.objects.create(
            nombre="Categoria vacia"
        )

        self.asignar(
            "view_categoria",
            "delete_categoria"
        )

        self.comprobar(
            "delete",
            reverse(
                "admin-categoria-detail",
                args=[categoria.pk]
            ),
            204
        )

        self.assertFalse(
            Categoria.objects.filter(
                pk=categoria.pk
            ).exists()
        )

    def test_11_crear_producto_autorizacion(self):
        self.asignar(
            "view_producto",
            "add_producto"
        )

        self.comprobar(
            "post", self.productos, 400, {}
        )

        self.comprobar(
            "patch", self.detalle_producto, 403, {}
        )

    def test_12_editar_producto(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        self.comprobar(
            "patch",
            self.detalle_producto,
            200,
            {"nombre": "Producto modificado"}
        )

        self.producto.refresh_from_db()

        self.assertEqual(
            self.producto.nombre,
            "Producto modificado"
        )

    def test_13_eliminar_producto(self):
        self.asignar(
            "view_producto",
            "delete_producto"
        )

        self.comprobar(
            "delete",
            self.detalle_producto,
            204
        )

        self.assertFalse(
            Producto.objects.filter(
                pk=self.producto.pk
            ).exists()
        )

    def test_14_imagenes_con_permiso_creacion(self):
        self.asignar(
            "view_producto",
            "add_producto"
        )

        respuesta = self.client.post(
            self.imagenes, {}, format="multipart"
        )

        self.assertEqual(respuesta.status_code, 400)

    def test_15_imagenes_con_permiso_edicion(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        respuesta = self.client.post(
            self.imagenes, {}, format="multipart"
        )

        self.assertEqual(respuesta.status_code, 400)

    def test_16_permisos_heredados(self):
        rol = Group.objects.create(
            name="Gestor de catalogo prueba"
        )

        rol.permissions.set(
            self.permisos("view_producto")
        )

        self.usuario.groups.add(rol)
        self.autenticar()

        self.comprobar("get", self.productos, 200)
        self.comprobar("get", self.categorias, 403)

    def test_17_revocacion_permisos(self):
        self.asignar("view_producto")
        self.comprobar("get", self.productos, 200)

        self.asignar()
        self.comprobar("get", self.productos, 403)

    def test_18_usuario_inactivo(self):
        self.asignar("view_producto")

        self.usuario.estado_cuenta = (
            self.usuario.EstadoCuenta.INACTIVA
        )

        self.usuario.save()
        self.autenticar()

        self.comprobar("get", self.productos, 403)

    def test_19_staff_sin_permisos(self):
        self.usuario.is_staff = True
        self.usuario.save()

        self.asignar()

        self.comprobar("get", self.productos, 403)
        self.comprobar("get", self.categorias, 403)

    def test_20_superusuario(self):
        self.usuario.is_staff = True
        self.usuario.is_superuser = True
        self.usuario.save()

        self.autenticar()

        self.comprobar("get", self.productos, 200)
        self.comprobar("get", self.categorias, 200)


class AutorizacionPreciosTests(AutorizacionCatalogoTests):

    def setUp(self):
        self.variante = self.producto.variantes.first()

        self.url_precio = reverse(
            "admin-producto-precio-variante",
            kwargs={
                "pk": self.producto.pk,
                "variante_id": self.variante.pk
            }
        )

        self.precio_original = self.variante.precio

    def comprobar_precio_original(self):
        self.variante.refresh_from_db()
        self.assertEqual(
            self.variante.precio,
            self.precio_original
        )

    def datos_variante(self, precio):
        return {
            "variantes": [{
                "id": self.variante.pk,
                "sku": self.variante.sku,
                "precio": precio
            }]
        }

    def test_precio_01_sin_permisos(self):
        self.asignar()

        self.comprobar(
            "patch", self.url_precio,
            403, {"precio": "18000.00"}
        )

        self.comprobar_precio_original()

    def test_precio_02_solo_consulta(self):
        self.asignar("view_producto")

        self.comprobar(
            "patch", self.url_precio,
            403, {"precio": "18000.00"}
        )

    def test_precio_03_solo_editar_producto(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        self.comprobar(
            "patch", self.url_precio,
            403, {"precio": "18000.00"}
        )

    def test_precio_04_sin_consulta(self):
        self.asignar("change_precio_variante")

        self.comprobar(
            "patch", self.url_precio,
            403, {"precio": "18000.00"}
        )

    def test_precio_05_edicion_autorizada(self):
        from decimal import Decimal

        self.asignar(
            "view_producto",
            "change_precio_variante"
        )

        self.comprobar(
            "patch", self.url_precio,
            200, {"precio": "18000.00"}
        )

        self.variante.refresh_from_db()

        self.assertEqual(
            self.variante.precio,
            Decimal("18000.00")
        )

    def test_precio_06_no_editar_producto(self):
        self.asignar(
            "view_producto",
            "change_precio_variante"
        )

        self.comprobar(
            "patch", self.detalle_producto,
            403, {"nombre": "Cambio no autorizado"}
        )

    def test_precio_07_bloquear_cambio_indirecto(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        self.comprobar(
            "patch", self.detalle_producto,
            403, self.datos_variante("18000.00")
        )

        self.comprobar_precio_original()

    def test_precio_08_permitir_precio_sin_cambios(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        self.comprobar(
            "patch", self.detalle_producto,
            200,
            self.datos_variante(str(self.precio_original))
        )

        self.comprobar_precio_original()

    def test_precio_09_bloquear_eliminar_variantes(self):
        self.asignar(
            "view_producto",
            "change_producto"
        )

        self.comprobar(
            "patch", self.detalle_producto,
            403, {"variantes": []}
        )

        self.comprobar_precio_original()

    def test_precio_10_validar_montos(self):
        self.asignar(
            "view_producto",
            "change_precio_variante"
        )

        for precio in (
            "0", "-100", "abc", "10.999",
            "10000000000.00"
        ):
            with self.subTest(precio=precio):
                self.comprobar(
                    "patch", self.url_precio,
                    400, {"precio": precio}
                )

        self.comprobar_precio_original()

    def test_precio_11_rechazar_campos_adicionales(self):
        self.asignar(
            "view_producto",
            "change_precio_variante"
        )

        self.comprobar(
            "patch", self.url_precio,
            400, {
                "precio": "18000.00",
                "sku": "CAMBIO-NO-AUTORIZADO"
            }
        )

        self.comprobar_precio_original()

    def test_precio_12_revocar_permiso(self):
        self.asignar(
            "view_producto",
            "change_precio_variante"
        )

        self.comprobar(
            "patch", self.url_precio,
            200, {"precio": "18000.00"}
        )

        self.asignar("view_producto")

        self.comprobar(
            "patch", self.url_precio,
            403, {"precio": "20000.00"}
        )


for nombre in vars(AutorizacionCatalogoTests):
    if nombre.startswith("test_"):
        setattr(AutorizacionPreciosTests, nombre, None)
