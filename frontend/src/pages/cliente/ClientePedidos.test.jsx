import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClientePedidos from './ClientePedidos';
import { cancelarPedido, obtenerPedidos, descargarFactura } from '../../api/pedidoService';
import { primerError } from '../../utils/errores';

let mockLocationState = null;

// Simula useLocation para probar avisos de nuevo pedido o apertura inicial de detalle
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useLocation: () => ({ state: mockLocationState }),
  };
});

// Simula el servicio de pedidos para controlar listado, cancelación y descarga de factura
vi.mock('../../api/pedidoService', () => ({
  cancelarPedido: vi.fn(),
  obtenerPedidos: vi.fn(),
  descargarFactura: vi.fn(),
}));

// Simula el formateador de errores compartidos
vi.mock('../../utils/errores', () => ({
  primerError: vi.fn((err) => err?.message || 'Error inesperado.'),
}));

// Simula componentes UI compartidos para aislar el renderizado de Mis Pedidos
vi.mock('../../components/ui', () => ({
  Alert: ({ title, message, onClose }) => (
    <div role="alert">
      <strong>{title}</strong>: {message}
      {onClose && (
        <button type="button" onClick={onClose}>
          Cerrar alerta
        </button>
      )}
    </div>
  ),
  Badge: ({ text }) => <span>{text}</span>,
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  SectionHeading: ({ eyebrow, title }) => (
    <div>
      <span>{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  ),
}));

// Simula PagarPedidoModal para probar la apertura y confirmación de pago
vi.mock('../../components/cliente/PagarPedidoModal', () => ({
  default: ({ pedido, onPagado, onClose }) => (
    <div role="dialog" aria-label="Pagar pedido">
      <span>Pagando pedido #{pedido.id}</span>
      <button
        type="button"
        onClick={() =>
          onPagado({
            ...pedido,
            estado_pedido: 'PAGADO',
            estado_texto: 'Pagado',
            puede_pagar: false,
            factura_disponible: true,
          })
        }
      >
        Simular pago completado
      </button>
      <button type="button" onClick={onClose}>
        Cerrar modal de pago
      </button>
    </div>
  ),
}));

// Datos simulados de pedidos del cliente
const pedidosMock = [
  {
    id: 401,
    fecha_pedido: '2026-11-25T15:30:00Z',
    estado_pedido: 'PENDIENTE',
    estado_texto: 'Pendiente de pago',
    total_final: 5750,
    subtotal: 5000,
    costo_envio: 0,
    total_impuestos: 750,
    total_descuento: 0,
    cupon: null,
    direccion_texto: 'Col. Loma Linda, Tegucigalpa',
    puede_pagar: true,
    puede_cancelar: true,
    factura_disponible: false,
    detalles: [
      {
        id: 1,
        cantidad: 1,
        producto: 'Hélice DJI 9450S',
        sku: 'HEL-9450S',
        precio_unitario: 5000,
        subtotal_linea: 5000,
      },
    ],
    transacciones: [],
  },
  {
    id: 402,
    fecha_pedido: '2026-11-18T11:00:00Z',
    estado_pedido: 'ENTREGADO',
    estado_texto: 'Entregado',
    total_final: 11500,
    subtotal: 10000,
    costo_envio: 0,
    total_impuestos: 1500,
    total_descuento: 0,
    cupon: null,
    direccion_texto: 'Residencial El Trapiche, Tegucigalpa',
    puede_pagar: false,
    puede_cancelar: false,
    factura_disponible: true,
    detalles: [
      {
        id: 2,
        cantidad: 1,
        producto: 'Sensor LiDAR Livox',
        sku: 'LID-LIV01',
        precio_unitario: 10000,
        subtotal_linea: 10000,
      },
    ],
    transacciones: [
      {
        id: 9,
        forma_texto: 'Tarjeta de crédito',
        tarjeta: '•••• 4242',
        estado_texto: 'Aprobado',
        id_transaccion_externa: 'TX-9988',
      },
    ],
  },
];

function renderConRouter(ui) {
  // Envuelve el componente en MemoryRouter para soportar enlaces Link
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ClientePedidos', () => {
  beforeEach(() => {
    // Limpia mocks y restablece el estado de ubicación antes de cada prueba
    vi.restoreAllMocks();
    mockLocationState = null;
  });

  test('muestra vista vacía y enlace al catálogo cuando no hay pedidos', async () => {
    obtenerPedidos.mockResolvedValue([]);

    renderConRouter(<ClientePedidos />);

    // Verifica mensaje sin pedidos y enlace al catálogo
    expect(await screen.findByText('Todavía no has hecho pedidos.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toBeTruthy();
  });

  test('expande el detalle de un pedido, abre modal de pago y actualiza su estado', async () => {
    obtenerPedidos.mockResolvedValue(pedidosMock);

    renderConRouter(<ClientePedidos />);
    expect(await screen.findByText('Pedido #401')).toBeTruthy();

    // Abre el detalle del pedido #401
    const botonesDetalle = screen.getAllByRole('button', { name: /Detalle/i });
    fireEvent.click(botonesDetalle[0]);

    expect(screen.getByText(/Hélice DJI 9450S/i)).toBeTruthy();
    expect(screen.getByText(/Col\. Loma Linda, Tegucigalpa/i)).toBeTruthy();

    // Abre el modal de pago y simula el pago completado
    fireEvent.click(screen.getByRole('button', { name: 'Pagar' }));
    expect(screen.getByRole('dialog', { name: 'Pagar pedido' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Simular pago completado' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar modal de pago' }));

    expect(await screen.findByText('Pagado')).toBeTruthy();
  });

  test('cancela un pedido con confirmación y descarga factura en pedido entregado', async () => {
    obtenerPedidos.mockResolvedValue(pedidosMock);
    cancelarPedido.mockResolvedValue({
      ...pedidosMock[0],
      estado_pedido: 'CANCELADO',
      estado_texto: 'Cancelado',
      puede_pagar: false,
      puede_cancelar: false,
    });
    descargarFactura.mockResolvedValue();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderConRouter(<ClientePedidos />);
    await screen.findByText('Pedido #401');

    // Abre el primer pedido y confirma su cancelación
    const botonesDetalle = screen.getAllByRole('button', { name: /Detalle/i });
    fireEvent.click(botonesDetalle[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar pedido' }));

    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith('¿Cancelar el pedido #401?');
      expect(cancelarPedido).toHaveBeenCalledWith(401);
    });
    expect(await screen.findByText('Cancelado')).toBeTruthy();

    // Abre el segundo pedido y descarga su factura
    fireEvent.click(botonesDetalle[1]);
    fireEvent.click(screen.getByRole('button', { name: /Descargar factura/i }));

    await waitFor(() => {
      expect(descargarFactura).toHaveBeenCalledWith(402);
    });
  });

  test('muestra alerta de nuevo pedido cuando llega desde el checkout', async () => {
    mockLocationState = { nuevoPedido: 401 };
    obtenerPedidos.mockResolvedValue(pedidosMock);

    renderConRouter(<ClientePedidos />);

    // Verifica la alerta de confirmación para el pedido recién creado
    const alertas = await screen.findAllByRole('alert');
    expect(
      alertas.some((a) =>
        a.textContent.includes('Tu pedido #401 está listo para pagar.')
      )
    ).toBe(true);
  });
});