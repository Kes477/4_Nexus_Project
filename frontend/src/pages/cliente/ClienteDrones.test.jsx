import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClienteDrones } from './ClienteDrones';
import { getProductos } from '../../api/droneService';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar redirecciones desde el flujo de compra
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Simula el servicio de catálogo de drones
vi.mock('../../api/droneService', () => ({
  getProductos: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el catálogo de drones
vi.mock('../../components/ui', () => ({
  Loader: ({ text }) => <div>{text}</div>,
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
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
  SearchBar: ({ value, onChange, placeholder }) => (
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  ),
  Select: ({ options, value, onChange }) => (
    <select aria-label="Categoría" value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

// Simula ProductCard para probar la acción de comprar y filtro de catálogo
vi.mock('../../components/domain/Card', () => ({
  ProductCard: ({ product, onCotizar, buttonLabel }) => (
    <div data-testid={`dron-${product.id}`}>
      <span>{product.name}</span>
      <span>{product.category}</span>
      <span>{product.price}</span>
      <button type="button" onClick={() => onCotizar(product)}>
        {buttonLabel}
      </button>
    </div>
  ),
}));

// Simula CheckoutComprarAhora para verificar apertura al comprar dron ligero
vi.mock('../../components/cliente/CheckoutComprarAhora', () => ({
  default: ({ producto, onBack }) => (
    <div data-testid="checkout-comprar-ahora">
      <span>Comprando: {producto.nombre}</span>
      <button type="button" onClick={onBack}>
        Volver al catálogo de compra
      </button>
    </div>
  ),
}));

// Datos simulados del catálogo con artículos y un servicio que debe excluirse
const productosCatalogoMock = [
  {
    id: 1,
    nombre: 'DJI Mini 4 Pro',
    tipo_producto: 'ARTICULO',
    marca: 'DJI',
    precio_desde: '24000',
    peso_kg: '0.25',
  },
  {
    id: 2,
    nombre: 'Agras T40 Agrícola',
    tipo_producto: 'ARTICULO',
    marca: 'DJI Enterprise',
    precio_desde: '185000',
    peso_kg: '42.0',
  },
  {
    id: 3,
    nombre: 'Mapeo con Drone',
    tipo_producto: 'SERVICIO',
    marca: '4Nexus',
    precio_desde: '8500',
  },
];

describe('ClienteDrones', () => {
  beforeEach(() => {
    // Limpia mocks y prepara sesión simulada antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
  });

  test('filtra solo artículos, busca por nombre y filtra por categoría', async () => {
    getProductos.mockResolvedValue(productosCatalogoMock);

    render(<ClienteDrones />);

    // Verifica artículos visibles y exclusión de elementos tipo SERVICIO
    expect(await screen.findByText('DJI Mini 4 Pro')).toBeTruthy();
    expect(screen.getByText('Agras T40 Agrícola')).toBeTruthy();
    expect(screen.queryByText('Mapeo con Drone')).toBeNull();

    // Filtra por texto en el buscador
    const buscador = screen.getByPlaceholderText('Buscar dron por nombre...');
    fireEvent.change(buscador, { target: { value: 'Mini' } });
    expect(screen.getByText('DJI Mini 4 Pro')).toBeTruthy();
    expect(screen.queryByText('Agras T40 Agrícola')).toBeNull();

    // Limpia búsqueda y filtra por categoría DJI Enterprise
    fireEvent.change(buscador, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Categoría'), {
      target: { value: 'DJI Enterprise' },
    });
    expect(screen.getByText('Agras T40 Agrícola')).toBeTruthy();
    expect(screen.queryByText('DJI Mini 4 Pro')).toBeNull();
  });

  test('abre compra directa para dron <= 2.5 kg y modal de piloto para dron > 2.5 kg', async () => {
    getProductos.mockResolvedValue(productosCatalogoMock);

    render(<ClienteDrones />);
    await screen.findByText('DJI Mini 4 Pro');

    // Al comprar el dron de 0.25 kg abre CheckoutComprarAhora
    const botonesComprar = screen.getAllByRole('button', { name: 'Comprar Ahora' });
    fireEvent.click(botonesComprar[0]);
    expect(screen.getByText('Comprando: DJI Mini 4 Pro')).toBeTruthy();

    // Regresa al catálogo y pulsa comprar en el dron de 42 kg para abrir el modal
    fireEvent.click(screen.getByRole('button', { name: 'Volver al catálogo de compra' }));
    const botonesActualizados = screen.getAllByRole('button', { name: 'Comprar Ahora' });
    fireEvent.click(botonesActualizados[1]);

    expect(
      screen.getByRole('dialog', { name: 'Solicitar cambio a Piloto' })
    ).toBeTruthy();
  });

  test('envía la solicitud de cambio a piloto y muestra confirmación', async () => {
    getProductos.mockResolvedValue(productosCatalogoMock);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => JSON.stringify({ detail: 'Solicitud enviada' }),
    });

    render(<ClienteDrones />);
    await screen.findByText('DJI Mini 4 Pro');

    // Abre el modal desde el banner Cambiar a Piloto y envía la licencia
    fireEvent.click(screen.getByRole('button', { name: /Cambiar a Piloto/i }));
    fireEvent.change(screen.getByPlaceholderText('Ej. LIC-12345'), {
      target: { value: 'LIC-HN-778' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej. Piloto Avanzado'), {
      target: { value: 'Piloto Comercial' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    expect(await screen.findByText('¡Solicitud Enviada!')).toBeTruthy();
  });
});