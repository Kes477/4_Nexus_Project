from datetime import timedelta
from decimal import Decimal

from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from alquileres.tests import AlquilerBaseTest
from ventas.servicios import crear_pedido_con_precio, pagar_pedido

from .definiciones import ReporteVentas


class ReporteBaseTest(AlquilerBaseTest):

    def setUp(self):
        super().setUp()
        self.compra = crear_pedido_con_precio(self.cliente, self.dron, Decimal('1000.00'))
        pagar_pedido(self.compra, 'TARJETA', self.tarjeta())

        self.alquiler = self.alquilar(1, 4)
        pagar_pedido(self.alquiler.pedido, 'TARJETA', self.tarjeta('1111'))

        self.admin = self.crear_usuario('admin@nexus.com', '0801199900999')
        self.admin.is_staff = True
        self.admin.save()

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
