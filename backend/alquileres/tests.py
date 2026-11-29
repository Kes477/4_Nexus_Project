from datetime import timedelta
from decimal import Decimal
from django.urls import reverse
from rest_framework import status
from django.core.exceptions import ValidationError
from django.utils import timezone

from inventario.models import Almacen, EstadoDron, Inventario
from ventas.models import MetodoPago, Pedido
from ventas.servicios import cancelar_pedido, crear_pedido_con_precio, pagar_pedido, stock_disponible
from ventas.tests import PedidoBaseTest

from .models import Alquiler, TarifaAlquiler
from .servicios import cotizar_alquiler, crear_alquiler, unidades_libres, entregar_alquiler, recibir_alquiler


def dia(n):
    "Hoy + n días."
    return timezone.localdate() + timedelta(days=n)


class AlquilerBaseTest(PedidoBaseTest):
    """
    Reutiliza el cliente, la dirección y el dron (Mini 5 Pro) de las pruebas de ventas.
    Agrega una flota de 2 unidades a L 450 por día.
    """

    def setUp(self):
        super().setUp()
        flota = Almacen.objects.create(
            nombre='Flota de alquiler', direccion='Bodega 2', es_flota_alquiler=True,
        )
        self.inventario_flota = Inventario.objects.create(
            almacen=flota, variante=self.dron, cantidad_disponible=2,
        )
        self.unidades = [
            EstadoDron.objects.create(inventario=self.inventario_flota) for _ in range(2)
        ]
        TarifaAlquiler.objects.create(variante=self.dron, precio_dia=Decimal('450.00'))

    def alquilar(self, inicio=1, fin=4, cliente=None):
        cliente = cliente or self.cliente
        direccion = self.direccion if cliente == self.cliente else self.direccion_de(cliente)
        return crear_alquiler(cliente, self.dron, dia(inicio), dia(fin), direccion)

    def direccion_de(self, usuario):
        return type(self.direccion).objects.create(
            usuario=usuario, ubicacion=self.direccion.ubicacion, linea_direccion1='Col. Palmira',
        )

    def tarjeta(self, ultimos='4242'):
        return MetodoPago.objects.create(
            usuario=self.cliente, tipo_tarjeta='Visa', ultimos_cuatro=ultimos,
            token_pasarela='tok_sim_prueba', fecha_expiracion='12/2099',
        )


############################       1. DISPONIBILIDAD POR FECHAS       ############################


class DisponibilidadTests(AlquilerBaseTest):

    def test_las_fechas_que_se_cruzan_ocupan_unidades(self):
        self.alquilar(5, 8)                                              # Ana:  5–8
        self.alquilar(6, 10, cliente=self.crear_usuario('luis@nexus.com', '0801199900811'))  # Luis: 6–10

        self.assertEqual(unidades_libres(self.dron, dia(6), dia(8)), 0)   # las dos ocupadas
        self.assertEqual(unidades_libres(self.dron, dia(5), dia(5)), 1)   # solo Ana
        self.assertEqual(unidades_libres(self.dron, dia(12), dia(15)), 2) # ya volvieron

    def test_sin_unidades_libres_no_se_alquila(self):
        self.alquilar(1, 3)
        self.alquilar(1, 3, cliente=self.crear_usuario('luis@nexus.com', '0801199900811'))

        with self.assertRaises(ValidationError):
            self.alquilar(2, 2)

    def test_unidad_en_mantenimiento_no_cuenta(self):
        unidad = self.unidades[0]
        unidad.estado = EstadoDron.Estado.MANTENIMIENTO
        unidad.save()

        self.assertEqual(unidades_libres(self.dron, dia(1), dia(3)), 1)

    def test_un_cancelado_libera_las_fechas(self):
        alquiler = self.alquilar(1, 3)
        cancelar_pedido(alquiler.pedido)

        alquiler.refresh_from_db()
        self.assertEqual(alquiler.estado, Alquiler.Estado.CANCELADO)
        self.assertEqual(unidades_libres(self.dron, dia(1), dia(3)), 2)


############################       2. CREAR Y PAGAR       ############################


class CrearAlquilerTests(AlquilerBaseTest):

    def test_crea_el_alquiler_y_su_pedido(self):
        alquiler = self.alquilar(1, 4)   # 4 días

        self.assertEqual(alquiler.estado, Alquiler.Estado.PENDIENTE)
        self.assertEqual(alquiler.dias, 4)
        pedido = alquiler.pedido
        self.assertEqual(pedido.subtotal, Decimal('1800.00'))           # 4 × 450
        self.assertEqual(pedido.costo_envio, Decimal('150.00'))
        self.assertEqual(pedido.total_impuestos, Decimal('270.00'))      # 15 % de 1800
        self.assertEqual(pedido.total_final, Decimal('2220.00'))
        detalle = pedido.detalles.get()
        self.assertEqual((detalle.cantidad, detalle.precio_unitario), (4, Decimal('450.00')))

    def test_la_cotizacion_coincide_con_el_pedido(self):
        cotizacion = cotizar_alquiler(self.dron, dia(1), dia(4))
        alquiler = self.alquilar(1, 4)

        self.assertEqual(cotizacion['total_final'], alquiler.pedido.total_final)
        self.assertEqual(cotizacion['unidades_libres'], 2)

    def test_pagar_lo_reserva(self):
        alquiler = self.alquilar(1, 4)
        pagar_pedido(alquiler.pedido, 'TARJETA', self.tarjeta())

        alquiler.refresh_from_db()
        self.assertEqual(alquiler.estado, Alquiler.Estado.RESERVADO)

    def test_tarjeta_rechazada_sigue_pendiente(self):
        alquiler = self.alquilar(1, 4)
        pagar_pedido(alquiler.pedido, 'TARJETA', self.tarjeta('0000'))

        alquiler.refresh_from_db()
        self.assertEqual(alquiler.estado, Alquiler.Estado.PENDIENTE)

    def test_no_se_paga_contra_entrega(self):
        alquiler = self.alquilar(1, 4)
        with self.assertRaises(ValidationError):
            pagar_pedido(alquiler.pedido, 'CONTRA_ENTREGA')


############################       3. REGLAS       ############################


class ReglasAlquilerTests(AlquilerBaseTest):

    def test_fechas_invalidas(self):
        for inicio, fin in [(-1, 2), (3, 1), (1, 40)]:   # pasado, al revés, más de 30 días
            with self.subTest(inicio=inicio, fin=fin), self.assertRaises(ValidationError):
                self.alquilar(inicio, fin)

    def test_sin_tarifa_activa_no_se_alquila(self):
        TarifaAlquiler.objects.update(activa=False)
        with self.assertRaises(ValidationError):
            self.alquilar()

    def test_no_alquila_si_debe_cargos(self):
        anterior = self.alquilar(1, 2)
        anterior.pedido_cargos = crear_pedido_con_precio(self.cliente, self.dron, Decimal('300'))
        anterior.save()

        with self.assertRaises(ValidationError):
            self.alquilar(10, 12)

    def test_la_flota_no_se_vende(self):
        # Ventas solo ve las 3 unidades del almacén de Tegucigalpa, no las 2 de la flota
        self.assertEqual(stock_disponible(self.dron), 3)

    def test_direccion_de_otro_cliente(self):
        otro = self.crear_usuario('luis@nexus.com', '0801199900811')
        with self.assertRaises(ValidationError):
            crear_alquiler(self.cliente, self.dron, dia(1), dia(2), self.direccion_de(otro))

    def test_el_pedido_queda_en_mis_pedidos(self):
        alquiler = self.alquilar()
        self.assertIn(alquiler.pedido, Pedido.objects.filter(usuario=self.cliente))


############################       4. API       ############################


class AlquilerAPITests(AlquilerBaseTest):

    def setUp(self):
        super().setUp()
        self.url = reverse('alquiler-list')
        self.url_cotizar = reverse('alquiler-cotizar')

    def datos(self, inicio=1, fin=4, **extra):
        return {
            'variante': self.dron.id,
            'fecha_inicio': dia(inicio).isoformat(),
            'fecha_fin': dia(fin).isoformat(),
            **extra,
        }

    def test_cotizar_es_publico(self):
        self.client.force_authenticate(user=None)
        respuesta = self.client.get(self.url_cotizar, self.datos())
        self.assertEqual(respuesta.status_code, status.HTTP_200_OK)
        self.assertEqual(respuesta.data['dias'], 4)
        self.assertEqual(respuesta.data['total_final'], '2220.00')
        self.assertEqual(respuesta.data['unidades_libres'], 2)

    def test_cotizar_con_fechas_invalidas(self):
        respuesta = self.client.get(self.url_cotizar, self.datos(3, 1))
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_alquilar_y_verlo_en_el_historial(self):
        respuesta = self.client.post(self.url, self.datos(direccion=self.direccion.id), format='json')

        self.assertEqual(respuesta.status_code, status.HTTP_201_CREATED)
        self.assertEqual(respuesta.data['estado'], 'PENDIENTE')
        self.assertEqual(respuesta.data['total'], '2220.00')
        self.assertIsNotNone(respuesta.data['pedido'])

        lista = self.client.get(self.url).data
        self.assertEqual([a['id'] for a in lista], [respuesta.data['id']])

    def test_sin_unidades_libres_responde_400(self):
        self.alquilar(1, 4)
        self.alquilar(1, 4, cliente=self.crear_usuario('luis@nexus.com', '0801199900811'))

        respuesta = self.client.post(self.url, self.datos(direccion=self.direccion.id), format='json')
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_no_usa_direcciones_ajenas(self):
        otro = self.crear_usuario('luis@nexus.com', '0801199900811')
        respuesta = self.client.post(self.url, self.datos(direccion=self.direccion_de(otro).id), format='json')
        self.assertEqual(respuesta.status_code, status.HTTP_400_BAD_REQUEST)

    def test_no_ve_alquileres_ajenos(self):
        alquiler = self.alquilar()
        otro = self.crear_usuario('luis@nexus.com', '0801199900811')
        self.client.force_authenticate(user=otro)

        self.assertEqual(self.client.get(self.url).data, [])
        respuesta = self.client.get(reverse('alquiler-detail', args=[alquiler.id]))
        self.assertEqual(respuesta.status_code, status.HTTP_404_NOT_FOUND)

    def test_el_catalogo_muestra_el_precio_de_alquiler(self):
        respuesta = self.client.get(reverse('producto-detail', args=[self.dron.producto_id]))
        variante = next(v for v in respuesta.data['variantes'] if v['id'] == self.dron.id)
        self.assertEqual(variante['precio_alquiler_dia'], '450.00')



############################       5. ENTREGA Y DEVOLUCIÓN       ############################


class GestionAlquilerTests(AlquilerBaseTest):

    def alquiler_pagado(self, inicio=0, fin=2):
        alquiler = self.alquilar(inicio, fin)
        pagar_pedido(alquiler.pedido, 'TARJETA', self.tarjeta())
        alquiler.refresh_from_db()
        return alquiler

    def atrasar(self, alquiler, dias):
        "Simula que el alquiler terminó hace `dias` días."
        Alquiler.objects.filter(pk=alquiler.pk).update(
            fecha_inicio=dia(-dias - 2), fecha_fin=dia(-dias),
        )

    def test_entregar_asigna_un_dron_de_la_flota(self):
        alquiler = entregar_alquiler(self.alquiler_pagado())

        self.assertEqual(alquiler.estado, Alquiler.Estado.EN_CURSO)
        self.assertEqual(alquiler.unidad.estado, EstadoDron.Estado.ALQUILADO)
        self.inventario_flota.refresh_from_db()
        self.assertEqual(self.inventario_flota.cantidad_disponible, 1)   # salió 1 de 2
        self.assertTrue(self.inventario_flota.movimientos.filter(tipo='SALIDA').exists())

    def test_no_se_entrega_sin_pagar(self):
        with self.assertRaises(ValidationError):
            entregar_alquiler(self.alquilar(0, 2))

    def test_no_se_entrega_antes_de_la_fecha(self):
        with self.assertRaises(ValidationError):
            entregar_alquiler(self.alquiler_pagado(inicio=2, fin=4))

    def test_no_se_entrega_si_todos_estan_en_mantenimiento(self):
        alquiler = self.alquiler_pagado()
        EstadoDron.objects.update(estado=EstadoDron.Estado.MANTENIMIENTO)

        with self.assertRaises(ValidationError):
            entregar_alquiler(alquiler)

    def test_devolucion_a_tiempo_sin_cargos(self):
        alquiler = recibir_alquiler(entregar_alquiler(self.alquiler_pagado()))

        self.assertEqual(alquiler.estado, Alquiler.Estado.DEVUELTO)
        self.assertIsNone(alquiler.pedido_cargos)
        self.assertEqual(alquiler.unidad.estado, EstadoDron.Estado.DISPONIBLE)
        self.inventario_flota.refresh_from_db()
        self.assertEqual(self.inventario_flota.cantidad_disponible, 2)   # volvió

    def test_devolucion_con_retraso_cobra_y_bloquea(self):
        alquiler = entregar_alquiler(self.alquiler_pagado())
        self.atrasar(alquiler, 3)

        alquiler = recibir_alquiler(alquiler)
        self.assertEqual(alquiler.pedido_cargos.subtotal, Decimal('1350.00'))   # 3 × 450
        self.assertEqual(alquiler.pedido_cargos.estado_pedido, Pedido.Estado.PENDIENTE)
        self.assertIn('Retraso: 3 día(s)', alquiler.observaciones)

        with self.assertRaises(ValidationError):   # debe los cargos
            self.alquilar(10, 12)

    def test_pagar_los_cargos_desbloquea(self):
        alquiler = entregar_alquiler(self.alquiler_pagado())
        self.atrasar(alquiler, 1)
        alquiler = recibir_alquiler(alquiler)

        pagar_pedido(alquiler.pedido_cargos, 'TARJETA', self.tarjeta())
        self.assertEqual(self.alquilar(10, 12).estado, Alquiler.Estado.PENDIENTE)

    def test_devolucion_con_danos_va_a_mantenimiento(self):
        alquiler = entregar_alquiler(self.alquiler_pagado())

        alquiler = recibir_alquiler(alquiler, cargo_danos=Decimal('800'), con_danos=True,
                                    observaciones='Hélice rota')
        self.assertEqual(alquiler.unidad.estado, EstadoDron.Estado.MANTENIMIENTO)
        self.assertEqual(alquiler.pedido_cargos.subtotal, Decimal('800.00'))
        self.assertEqual(alquiler.pedido_cargos.detalles.get().variante.sku, 'CARGO-ALQUILER')
        # El dron dañado ya no cuenta para alquilar
        self.assertEqual(unidades_libres(self.dron, dia(5), dia(6)), 1)

    def test_no_se_recibe_lo_que_no_se_entrego(self):
        with self.assertRaises(ValidationError):
            recibir_alquiler(self.alquiler_pagado())
