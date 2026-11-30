import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClienteCheckout from './ClienteCheckout';
import { obtenerDirecciones } from '../../api/direccionService';
import { confirmarPedido, resumenPedido } from '../../api/pedidoService';
import { useCarrito } from '../../hooks/useCarrito';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar la redirección tras confirmar el pedido
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Simula los servicios de direcciones, pedidos y el hook de carrito
vi.mock('../../api/direccionService', () => ({
  obtenerDirecciones: vi.fn(),
}));

vi.mock('../../api/pedidoService', () => ({
  confirmarPedido: vi.fn(),
  resumenPedido: vi.fn(),
}));

vi.mock('../../hooks/useCarrito', () => ({
  useCarrito: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el renderizado del checkout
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
  SectionHeading: ({ eyebrow, title }) => (
    <div>
      <span>{eyebrow}</span>
      <h2>{title}</h2>
    </div>
  ),
}));

// Datos simulados de direcciones, resumen de pedido y carrito
const direccionesMock = [
  { id: 1, linea_direccion1: 'Col. Kennedy', ubicacion_texto: 'Tegucigalpa', es_principal: false },
  { id: 2, linea_direccion1: 'Res. El Trapiche', ubicacion_texto: 'Tegucigalpa', es_principal: true },
];

const resumenBaseMock = {
  requiere_direccion: true,
  subtotal: 10000,
  total_descuento: 0,
  costo_envio: 150,
  total_impuestos: 1500,
  total_final: 11650,
  cupon: null,
};

const carritoMock = {
  detalles: [
    { id: 10, producto: 'Dron DJI Air 3', sku: 'DJI-AIR3', cantidad: 1, subtotal: 10000 },
  ],
};

function renderConRouter(ui) {
  // Envuelve el componente en MemoryRouter para soportar enlaces Link
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ClienteCheckout', () => {
  let recargarMock;

  beforeEach(() => {
    // Limpia mocks y prepara el hook del carrito antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    recargarMock = vi.fn().mockResolvedValue({});
    useCarrito.mockReturnValue({ carrito: carritoMock, recargar: recargarMock });
  });

  test('muestra alerta de error y enlace al catálogo si falla la carga inicial', async () => {
    obtenerDirecciones.mockRejectedValue({
      response: { data: { detail: 'No hay artículos en el carrito.' } },
    });
    resumenPedido.mockResolvedValue(null);

    renderConRouter(<ClienteCheckout />);

    // Comprueba alerta de error y acceso directo al catálogo
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('No hay artículos en el carrito.');
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toBeTruthy();
  });

  test('aplica y quita un cupón de descuento actualizando los totales', async () => {
    obtenerDirecciones.mockResolvedValue(direccionesMock);
    resumenPedido
      .mockResolvedValueOnce(resumenBaseMock)
      .mockResolvedValueOnce({
        ...resumenBaseMock,
        cupon: 'BIODRON10',
        total_descuento: 1000,
        total_final: 10650,
      })
      .mockResolvedValueOnce(resumenBaseMock);

    renderConRouter(<ClienteCheckout />);

    // Espera carga inicial y verifica dirección principal preseleccionada
    expect(await screen.findByText('Res. El Trapiche')).toBeTruthy();
    const radios = screen.getAllByRole('radio');
    expect(radios[1].checked).toBe(true);

    // Ingresa y aplica el código de cupón
    fireEvent.change(screen.getByPlaceholderText('Código de cupón'), {
      target: { value: 'BIODRON10' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar' }));

    expect(await screen.findByText('BIODRON10')).toBeTruthy();
    expect(screen.getByText('Descuento')).toBeTruthy();

    // Quita el cupón aplicado y verifica que vuelva el formulario
    fireEvent.click(screen.getByTitle('Quitar cupón'));
    expect(await screen.findByPlaceholderText('Código de cupón')).toBeTruthy();
  });

  test('confirma el pedido, recarga el carrito y redirige a Mis pedidos', async () => {
    obtenerDirecciones.mockResolvedValue(direccionesMock);
    resumenPedido.mockResolvedValue(resumenBaseMock);
    confirmarPedido.mockResolvedValue({ id: 321 });

    renderConRouter(<ClienteCheckout />);
    await screen.findByText(/Dron DJI Air 3/i);

    // Confirma la compra y verifica llamada al servicio, recarga y navegación
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar pedido' }));

    await waitFor(() => {
      expect(confirmarPedido).toHaveBeenCalledWith({
        direccion: 2,
        cupon: '',
      });
      expect(recargarMock).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/cliente/pedidos', {
        state: { nuevoPedido: 321 },
      });
    });
  });

  test('deshabilita confirmar pedido cuando requiere dirección y el cliente no tiene', async () => {
    obtenerDirecciones.mockResolvedValue([]);
    resumenPedido.mockResolvedValue(resumenBaseMock);

    renderConRouter(<ClienteCheckout />);

    // Verifica advertencia de dirección faltante y botón deshabilitado
    expect(await screen.findByText('Elige una dirección de envío.')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Confirmar pedido' }).hasAttribute('disabled')
    ).toBe(true);
  });
});