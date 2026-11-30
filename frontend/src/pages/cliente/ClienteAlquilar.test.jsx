import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClienteAlquilar from './ClienteAlquilar';
import { cotizarAlquiler, crearAlquiler } from '../../api/alquilerService';
import { obtenerDirecciones } from '../../api/direccionService';
import { getProducto } from '../../api/droneService';

const mockNavigate = vi.fn();
let mockLocationState = null;

// Simula react-router-dom para controlar el estado de navegación y redirecciones
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: mockLocationState }),
  };
});

// Simula los servicios de alquiler, direcciones y catálogo de drones
vi.mock('../../api/alquilerService', () => ({
  cotizarAlquiler: vi.fn(),
  crearAlquiler: vi.fn(),
}));

vi.mock('../../api/direccionService', () => ({
  obtenerDirecciones: vi.fn(),
}));

vi.mock('../../api/droneService', () => ({
  getProducto: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el flujo de alquiler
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
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Loader: ({ text }) => <div>{text}</div>,
  SectionHeading: ({ eyebrow, title }) => (
    <div>
      <span>{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  ),
}));

// Simula PagarPedidoModal para probar el pago anticipado y cierre de modal
vi.mock('../../components/cliente/PagarPedidoModal', () => ({
  default: ({ pedido, onPagado, onClose }) => (
    <div role="dialog" aria-label="Pagar pedido">
      <span>Pedido #{pedido.id}</span>
      <button
        type="button"
        onClick={() => onPagado({ puede_pagar: false })}
      >
        Confirmar pago
      </button>
      <button type="button" onClick={onClose}>
        Cerrar pago
      </button>
    </div>
  ),
}));

// Datos simulados del dron, variantes alquilables y direcciones del cliente
const detalleProductoMock = {
  id: 7,
  nombre: 'DJI Mavic 3 Pro',
  variantes: [
    { id: 10, sku: 'MAV3-RENT-1', precio_alquiler_dia: 1200 },
    { id: 11, sku: 'MAV3-SALE-ONLY', precio_alquiler_dia: null },
  ],
};

const direccionesMock = [
  { id: 3, linea_direccion1: 'Col. Palmira', ubicacion_texto: 'Tegucigalpa', es_principal: true },
];

const cotizacionMock = {
  dias: 2,
  precio_dia: 1200,
  subtotal: 2400,
  costo_envio: 150,
  total_impuestos: 382.5,
  total_final: 2932.5,
  unidades_libres: 3,
};

function renderConRouter(ui) {
  // Envuelve el componente en MemoryRouter para soportar enlaces como Link
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ClienteAlquilar', () => {
  beforeEach(() => {
    // Limpia mocks y restablece el estado de ubicación antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockLocationState = null;
  });

  test('muestra aviso y enlace al catálogo cuando no hay producto seleccionado', () => {
    renderConRouter(<ClienteAlquilar />);

    // Verifica mensaje informativo y enlace hacia /catalog
    expect(screen.getByText('Elige un dron')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ir al catálogo' })).toBeTruthy();
  });

  test('carga variantes alquilables, dirección y cotización, y completa reserva y pago', async () => {
    mockLocationState = { producto: { id: 7, nombre: 'DJI Mavic 3 Pro' } };
    getProducto.mockResolvedValue(detalleProductoMock);
    obtenerDirecciones.mockResolvedValue(direccionesMock);
    cotizarAlquiler.mockResolvedValue(cotizacionMock);
    crearAlquiler.mockResolvedValue({ id: 55, pedido: 88, total: 2932.5, estado: 'PENDIENTE' });

    renderConRouter(<ClienteAlquilar />);

    // Comprueba título, versión alquilable y resumen cotizado
    expect(await screen.findByText('Alquilar DJI Mavic 3 Pro')).toBeTruthy();
    expect(screen.getByText(/MAV3-RENT-1/i)).toBeTruthy();
    expect(screen.queryByText(/MAV3-SALE-ONLY/i)).toBeNull();
    expect(await screen.findByText(/3 dron\(es\) libre\(s\) en esas fechas\./i)).toBeTruthy();

    // Crea el alquiler y abre el modal de pago
    fireEvent.click(screen.getByRole('button', { name: 'Alquilar y pagar' }));

    await waitFor(() => {
      expect(crearAlquiler).toHaveBeenCalledWith(
        expect.objectContaining({ variante: 10, direccion: 3 })
      );
    });

    expect(await screen.findByRole('dialog', { name: 'Pagar pedido' })).toBeTruthy();

    // Confirma el pago y cierra el modal para redirigir a historial de alquileres
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pago' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar pago' }));

    expect(mockNavigate).toHaveBeenCalledWith('/cliente/historial', {
      state: { pestana: 'alquileres' },
    });
  });

  test('muestra alerta si no hay drones libres en las fechas seleccionadas', async () => {
    mockLocationState = { producto: { id: 7, nombre: 'DJI Mavic 3 Pro' } };
    getProducto.mockResolvedValue(detalleProductoMock);
    obtenerDirecciones.mockResolvedValue(direccionesMock);
    cotizarAlquiler.mockResolvedValue({ ...cotizacionMock, unidades_libres: 0 });

    renderConRouter(<ClienteAlquilar />);

    // Verifica el mensaje de sin disponibilidad y botón deshabilitado
    expect(
      await screen.findByText(/No hay drones libres en esas fechas\./i)
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Alquilar y pagar' }).hasAttribute('disabled')
    ).toBe(true);
  });
});