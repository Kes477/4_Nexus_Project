from datetime import timedelta
from decimal import Decimal

from django.urls import reverse
from django.contrib.auth.models import Permission
from django.utils import timezone
from rest_framework.test import APIClient

from alquileres.models import Alquiler
from alquileres.tests import AlquilerBaseTest, dia
from inventario.models import EstadoDron
from reparaciones.models import EquipoCliente, OrdenServicio
from usuarios.models import PerfilCliente, Tecnico
from ventas.servicios import crear_pedido_con_precio, pagar_pedido

from .definiciones import ReporteAlquileres, ReporteInventario, ReporteTaller, ReporteVentas


class ReporteBaseTest(AlquilerBaseTest):

    def setUp(self):
        super().setUp()
        self.compra = crear_pedido_con_precio(self.cliente, self.dron, Decimal('1000.00'))
        pagar_pedido(self.compra, 'TARJETA', self.tarjeta())

        self.alquiler = self.alquilar(1, 4)
        pagar_pedido(self.alquiler.pedido, 'TARJETA', self.tarjeta('1111'))

        self.admin = self.crear_usuario('admin@nexus.com', '0801199900999')
        self.admin.is_staff = False
        self.admin.save()
        self.admin.user_permissions.add(
            *Permission.objects.filter(
                content_type__app_label="reportes",
                codename__in=[
                    "consultar_reportes",
                    "exportar_reportes",
                ],
            )
        )

        self.api = APIClient()

    def url_reporte(self, clave='ventas'):
        return reverse('reporte-detalle', args=[clave])


############################       1. REPORTE DE VENTAS       ############################


class ReporteVentasTests(ReporteBaseTest):

    def test_trae_los_pagos_aprobados_con_su_tipo(self):
        datos = ReporteVentas().generar()

        tipos = sorted(fila['tipo'] for fila in datos['filas'])
        self.assertEqual(tipos, ['Alquiler', 'Compra'])
        resumen = {linea['etiqueta']: linea['valor'] for linea in datos['resumen']}
        self.assertEqual(resumen['Pagos'], 2)
        self.assertEqual(resumen['Ingresos totales'],
                         self.compra.total_final + self.alquiler.pedido.total_final)

    def test_un_pedido_sin_pagar_no_es_venta(self):
        crear_pedido_con_precio(self.cliente, self.dron, Decimal('500.00'))   # queda PENDIENTE
        self.assertEqual(len(ReporteVentas().generar()['filas']), 2)

    def test_tarjeta_rechazada_no_cuenta(self):
        pedido = crear_pedido_con_precio(self.cliente, self.dron, Decimal('500.00'))
        pagar_pedido(pedido, 'TARJETA', self.tarjeta('0000'))                # rechazada
        self.assertEqual(len(ReporteVentas().generar()['filas']), 2)

    def test_fuera_del_rango_no_aparece(self):
        ayer = timezone.localdate() - timedelta(days=1)
        datos = ReporteVentas(ayer - timedelta(days=10), ayer).generar()
        self.assertEqual(datos['filas'], [])


############################       2. API       ############################


class ReporteAPITests(ReporteBaseTest):

    def test_un_cliente_no_puede_verlos(self):
        self.api.force_authenticate(self.cliente)
        self.assertEqual(self.api.get(reverse('reporte-lista')).status_code, 403)
        self.assertEqual(self.api.get(self.url_reporte()).status_code, 403)

    def test_sin_sesion_no_puede_verlos(self):
        self.assertIn(self.api.get(self.url_reporte()).status_code, (401, 403))

    def test_lista_de_reportes(self):
        self.api.force_authenticate(self.admin)
        respuesta = self.api.get(reverse('reporte-lista'))
        self.assertEqual(respuesta.status_code, 200)
        self.assertIn('ventas', [r['clave'] for r in respuesta.data])

    def test_json(self):
        self.api.force_authenticate(self.admin)
        respuesta = self.api.get(self.url_reporte())
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(len(respuesta.data['filas']), 2)

    def test_pdf(self):
        self.api.force_authenticate(self.admin)
        respuesta = self.api.get(self.url_reporte(), {'formato': 'pdf'})
        self.assertEqual(respuesta.status_code, 200)
        self.assertEqual(respuesta['Content-Type'], 'application/pdf')
        self.assertTrue(respuesta.content.startswith(b'%PDF'))

    def test_csv(self):
        self.api.force_authenticate(self.admin)
        respuesta = self.api.get(self.url_reporte(), {'formato': 'csv'})
        self.assertEqual(respuesta.status_code, 200)
        texto = respuesta.content.decode('utf-8-sig')
        self.assertTrue(texto.startswith('Fecha de pago,Pedido,Cliente'))
        self.assertIn('attachment; filename="reporte-ventas-', respuesta['Content-Disposition'])

    def test_fechas_invertidas(self):
        self.api.force_authenticate(self.admin)
        respuesta = self.api.get(self.url_reporte(), {'desde': '2026-12-31', 'hasta': '2026-01-01'})
        self.assertEqual(respuesta.status_code, 400)

    def test_formato_desconocido(self):
        self.api.force_authenticate(self.admin)
        self.assertEqual(self.api.get(self.url_reporte(), {'formato': 'docx'}).status_code, 400)

    def test_reporte_que_no_existe(self):
        self.api.force_authenticate(self.admin)
        self.assertEqual(self.api.get(self.url_reporte('inventado')).status_code, 404)


############################       3. ALQUILERES       ############################


def resumen_de(datos):
    return {linea['etiqueta']: linea['valor'] for linea in datos['resumen']}


class ReporteAlquileresTests(ReporteBaseTest):

    def generar(self):
        # El alquiler de prueba empieza mañana: el rango tiene que incluirlo
        return ReporteAlquileres(timezone.localdate(), dia(10)).generar()

    def test_solo_cuenta_los_pagados(self):
        self.alquilar(5, 6)                       # queda PENDIENTE (sin pagar)
        datos = self.generar()

        self.assertEqual(len(datos['filas']), 1)
        resumen = resumen_de(datos)
        self.assertEqual(resumen['Días alquilados'], 4)
        self.assertEqual(resumen['Ingresos por alquiler'], Decimal('1800.00'))   # 4 × 450

    def test_marca_los_atrasados_y_sus_cargos(self):
        cargos = crear_pedido_con_precio(self.cliente, self.dron, Decimal('300.00'))
        Alquiler.objects.filter(pk=self.alquiler.pk).update(
            estado=Alquiler.Estado.EN_CURSO, unidad=self.unidades[0],
            fecha_inicio=dia(-5), fecha_fin=dia(-1), pedido_cargos=cargos,
        )
        datos = ReporteAlquileres(dia(-10), dia(0)).generar()

        self.assertEqual(datos['filas'][0]['estado'], 'Atrasado')
        resumen = resumen_de(datos)
        self.assertEqual(resumen['Atrasados ahora'], 1)
        self.assertEqual(resumen['Cargos por retraso o daños'], Decimal('300.00'))

    def test_fuera_del_rango_no_aparece(self):
        datos = ReporteAlquileres(dia(20), dia(25)).generar()
        self.assertEqual(datos['filas'], [])


############################       4. INVENTARIO       ############################


class ReporteInventarioTests(ReporteBaseTest):

    def fila(self, datos, almacen):
        return next(f for f in datos['filas'] if f['almacen'] == almacen)

    def test_no_usa_fechas_ni_almacenes_inactivos(self):
        datos = ReporteInventario().generar()
        self.assertIsNone(datos['desde'])
        self.assertNotIn('Viejo', [f['almacen'] for f in datos['filas']])

    def test_alertas_y_mantenimiento(self):
        self.inventario_flota.cantidad_disponible = 0
        self.inventario_flota.save()
        unidad = self.unidades[0]
        unidad.estado = EstadoDron.Estado.MANTENIMIENTO
        unidad.save()

        datos = ReporteInventario().generar()
        flota = self.fila(datos, 'Flota de alquiler')
        self.assertEqual(flota['uso'], 'Alquiler')
        self.assertEqual(flota['alerta'], 'Sin stock')
        self.assertEqual(flota['mantenimiento'], 1)
        self.assertEqual(flota['valor'], Decimal('0.00'))    # la flota no se vende
        self.assertEqual(resumen_de(datos)['Drones en mantenimiento'], 1)

    def test_valor_de_lo_que_se_vende(self):
        tegucigalpa = self.fila(ReporteInventario().generar(), 'Tegucigalpa')
        self.assertEqual(tegucigalpa['uso'], 'Venta')
        self.assertEqual(tegucigalpa['valor'], self.dron.precio * tegucigalpa['disponible'])


############################       5. TALLER       ############################


class ReporteTallerTests(ReporteBaseTest):

    def setUp(self):
        super().setUp()
        perfil = PerfilCliente.objects.create(usuario=self.cliente)
        equipo = EquipoCliente.objects.create(cliente=perfil, marca='DJI', modelo='Mavic 3')
        tecnico = Tecnico.objects.create(
            usuario=self.crear_usuario('tecnico@nexus.com', '0801199900888'),
            especialidad_tecnica='Drones',
        )
        self.abierta = OrdenServicio.objects.create(
            equipo=equipo, tecnico=tecnico, descripcion_problema='No enciende',
        )
        self.entregada = OrdenServicio.objects.create(
            equipo=equipo, tecnico=tecnico, descripcion_problema='Hélice rota',
        )
        pedido = crear_pedido_con_precio(self.cliente, self.dron, Decimal('1200.00'))
        pagar_pedido(pedido, 'TARJETA', self.tarjeta('2222'))

        OrdenServicio.objects.filter(pk=self.entregada.pk).update(
            estado=OrdenServicio.Estado.ENTREGADA, fecha_cierre=timezone.now(),
            costo=Decimal('1200.00'), pedido=pedido,
        )
        OrdenServicio.objects.filter(pk=self.abierta.pk).update(costo=Decimal('800.00'))

    def test_estados_y_cobros(self):
        resumen = resumen_de(ReporteTaller().generar())

        self.assertEqual(resumen['Órdenes'], 2)
        self.assertEqual(resumen['Abiertas'], 1)
        self.assertEqual(resumen['Entregadas'], 1)
        self.assertEqual(resumen['Cobrado'], Decimal('1200.00'))
        self.assertEqual(resumen['Por cobrar'], Decimal('800.00'))

    def test_la_reparacion_aparece_en_ventas(self):
        tipos = [fila['tipo'] for fila in ReporteVentas().generar()['filas']]
        self.assertIn('Reparación', tipos)

    def test_api_pdf_de_cada_reporte(self):
        self.api.force_authenticate(self.admin)
        for clave in ['ventas', 'alquileres', 'inventario', 'taller']:
            with self.subTest(clave=clave):
                respuesta = self.api.get(self.url_reporte(clave), {'formato': 'pdf'})
                self.assertEqual(respuesta.status_code, 200)
                self.assertTrue(respuesta.content.startswith(b'%PDF'))
