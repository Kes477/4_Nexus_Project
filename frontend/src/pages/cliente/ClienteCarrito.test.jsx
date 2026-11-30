import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ClienteCarrito from './ClienteCarrito';
import { useCarrito } from '../../hooks/useCarrito';

// Simula el hook del carrito para controlar estado y acciones
vi.mock('../../hooks/useCarrito', () => ({
  useCarrito: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el renderizado del carrito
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

// Datos simulados del carrito con un artículo y un servicio
const carritoMock = {
  cantidad_articulos: 3,
  subtotal: 15500,
  detalles: [
    {
      id: 1,
      producto: 'Batería Inteligente DJI',
      sku: 'BAT-DJI-01',
      tipo_producto: 'ARTICULO',
      precio_unitario: 4500,
      cantidad: 2,
      subtotal: 9000,
    },
    {
      id: 2,
      producto: 'Mapeo Topográfico',
      sku: 'SRV-MAP-02',
      tipo_producto: 'SERVICIO',
      precio_unitario: 6500,
      cantidad: 1,
      subtotal: 6500,
    },
  ],
};

function renderConRouter(ui) {
  // Envuelve el componente en MemoryRouter para soportar enlaces Link
  return render(<MemoryRouter>{ui}</MemoryRouter>);
}

describe('ClienteCarrito', () => {
  let cambiarCantidadMock;
  let quitarMock;
  let vaciarMock;

  beforeEach(() => {
    // Limpia mocks antes de cada prueba
    vi.restoreAllMocks();
    cambiarCantidadMock = vi.fn().mockResolvedValue({});
    quitarMock = vi.fn().mockResolvedValue({});
    vaciarMock = vi.fn().mockResolvedValue({});
  });

  test('muestra estado de carga cuando carrito es null y vista vacía cuando no tiene detalles', () => {
    useCarrito.mockReturnValue({
      carrito: null,
      cambiarCantidad: cambiarCantidadMock,
      quitar: quitarMock,
      vaciar: vaciarMock,
    });

    const { rerender } = renderConRouter(<ClienteCarrito />);
    expect(screen.getByText('Cargando carrito...')).toBeTruthy();

    // Renderiza carrito vacío y verifica enlace al catálogo
    useCarrito.mockReturnValue({
      carrito: { cantidad_articulos: 0, subtotal: 0, detalles: [] },
      cambiarCantidad: cambiarCantidadMock,
      quitar: quitarMock,
      vaciar: vaciarMock,
    });

    rerender(
      <MemoryRouter>
        <ClienteCarrito />
      </MemoryRouter>
    );
    expect(screen.getByText('Tu carrito está vacío.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Ver catálogo' })).toBeTruthy();
  });

  test('renderiza líneas, modifica cantidades de artículos, quita y vacía con confirmación', async () => {
    useCarrito.mockReturnValue({
      carrito: carritoMock,
      cambiarCantidad: cambiarCantidadMock,
      quitar: quitarMock,
      vaciar: vaciarMock,
    });
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderConRouter(<ClienteCarrito />);

    // Verifica productos, etiquetas de tipo y botones deshabilitados en servicios
    expect(screen.getByText('Batería Inteligente DJI')).toBeTruthy();
    expect(screen.getByText('Mapeo Topográfico')).toBeTruthy();

    const botonesAgregar = screen.getAllByTitle('Agregar uno');
    expect(botonesAgregar[0].hasAttribute('disabled')).toBe(false);
    expect(botonesAgregar[1].hasAttribute('disabled')).toBe(true);

    // Incrementa la cantidad del artículo y verifica la llamada al hook
    fireEvent.click(botonesAgregar[0]);
    await waitFor(() => {
      expect(cambiarCantidadMock).toHaveBeenCalledWith(1, 3);
    });

    // Quita el segundo elemento del carrito
    const botonesQuitar = screen.getAllByTitle('Quitar del carrito');
    fireEvent.click(botonesQuitar[1]);
    await waitFor(() => {
      expect(quitarMock).toHaveBeenCalledWith(2);
    });

    // Vacía todo el carrito tras confirmar en window.confirm
    fireEvent.click(screen.getByRole('button', { name: 'Vaciar carrito' }));
    await waitFor(() => {
      expect(confirmSpy).toHaveBeenCalledWith('¿Vaciar todo el carrito?');
      expect(vaciarMock).toHaveBeenCalledTimes(1);
    });
  });

  test('muestra alerta si falla una operación del carrito', async () => {
    cambiarCantidadMock.mockRejectedValue({
      response: { data: { detail: 'Stock insuficiente para este artículo.' } },
    });
    useCarrito.mockReturnValue({
      carrito: carritoMock,
      cambiarCantidad: cambiarCantidadMock,
      quitar: quitarMock,
      vaciar: vaciarMock,
    });

    renderConRouter(<ClienteCarrito />);

    // Intenta incrementar cantidad y verifica el mensaje de error
    fireEvent.click(screen.getAllByTitle('Agregar uno')[0]);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Stock insuficiente para este artículo.');
  });
});