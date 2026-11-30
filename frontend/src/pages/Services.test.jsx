import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Services from './Services';
import { getProducto, getProductos } from '../api/droneService';
import { useSesion } from '../hooks/useSesion';
import { useCarrito } from '../hooks/useCarrito';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar redirecciones a login y carrito
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Simula el servicio de catálogo para controlar listado y detalle de variantes
vi.mock('../api/droneService', () => ({
  getProducto: vi.fn(),
  getProductos: vi.fn(),
}));

// Simula los hooks de sesión y carrito
vi.mock('../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

vi.mock('../hooks/useCarrito', () => ({
  useCarrito: vi.fn(),
}));

// Simula el formateador de errores compartidos
vi.mock('../utils/errores', () => ({
  primerError: vi.fn((err) => err?.message || 'Error al agregar.'),
}));

// Simula Navbar y Footer para aislar la lógica del catálogo de servicios
vi.mock('../components/layout/Navbar', () => ({
  default: () => <nav data-testid="navbar">Navbar</nav>,
}));

vi.mock('../components/layout/Footer', () => ({
  default: () => <footer data-testid="footer">Footer</footer>,
}));

// Simula componentes UI compartidos
vi.mock('../components/ui', () => ({
  Loader: ({ text }) => <div>{text}</div>,
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  SearchBar: ({ value, onChange, placeholder }) => (
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  ),
  Select: ({ options, value, onChange }) => (
    <select aria-label={value} value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  Modal: ({ isOpen, title, onClose, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>
          Cerrar modal
        </button>
        {children}
      </div>
    ) : null,
}));

// Simula ProductCard para probar apertura del modal de cotización/contratación
vi.mock('../components/domain/Card', () => ({
  ProductCard: ({ product, onCotizar, buttonLabel }) => (
    <div data-testid={`srv-${product.id}`}>
      <span>{product.name}</span>
      <span>{product.price}</span>
      <button type="button" onClick={onCotizar}>
        {buttonLabel || 'Cotizar'} {product.name}
      </button>
    </div>
  ),
}));

// Datos simulados con servicios y un artículo excluido
const serviciosMock = [
  {
    id: 21,
    nombre: 'Fumigación Agrícola',
    tipo_producto: 'SERVICIO',
    precio_desde: '6500',
    descripcion: 'Aplicación aérea de precisión para cultivos.',
    imagen_principal: null,
  },
  {
    id: 22,
    nombre: 'Fotogrametría y Topografía',
    tipo_producto: 'SERVICIO',
    precio_desde: '9000',
    descripcion: 'Levantamiento georreferenciado con drones.',
    imagen_principal: null,
  },
  {
    id: 23,
    nombre: 'DJI Matrice 350 RTK',
    tipo_producto: 'ARTICULO',
    precio_desde: '180000',
    descripcion: 'Plataforma industrial de vuelo.',
  },
];

const detalleFumigacionMock = {
  id: 21,
  nombre: 'Fumigación Agrícola',
  variantes: [
    {
      id: 201,
      sku: 'FUM-HECT',
      precio: 6500,
      disponible: true,
      atributos: [{ valor_atributo: 'Por hectárea' }],
    },
  ],
};

describe('Services', () => {
  let agregarMock;

  beforeEach(() => {
    // Limpia mocks y prepara sesión anónima y carrito por defecto
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    agregarMock = vi.fn().mockResolvedValue({});
    useSesion.mockReturnValue({ usuario: null, rol: null });
    useCarrito.mockReturnValue({ agregar: agregarMock });
  });

  test('filtra servicios por búsqueda, excluye artículos y limpia filtros', async () => {
    getProductos.mockResolvedValue(serviciosMock);

    render(<Services />);

    // Verifica que carguen los servicios y se excluya el artículo
    expect(
      (await screen.findAllByText('Fumigación Agrícola')).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText('Fotogrametría y Topografía').length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('DJI Matrice 350 RTK')).toBeNull();
    expect(screen.getByText('2 servicios encontrados')).toBeTruthy();

    // Filtra por texto y verifica que desaparezca la tarjeta de Fumigación Agrícola
    fireEvent.change(screen.getByPlaceholderText('Buscar servicio...'), {
      target: { value: 'Fotogrametría' },
    });
    expect(screen.queryByTestId('srv-21')).toBeNull();
    expect(screen.getByText('1 servicio encontrado')).toBeTruthy();

    // Limpia filtros
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByText('2 servicios encontrados')).toBeTruthy();
  });

  test('redirige a login si un usuario sin sesión intenta contratar desde el modal', async () => {
    getProductos.mockResolvedValue(serviciosMock);

    render(<Services />);
    await screen.findAllByText('Fumigación Agrícola');

    // Abre el modal del servicio y pulsa iniciar sesión para contratar
    fireEvent.click(
      screen.getByRole('button', { name: 'Cotizar Servicio Fumigación Agrícola' })
    );
    expect(
      screen.getByRole('dialog', { name: 'Fumigación Agrícola' })
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Inicia sesión para contratar/i })
    );

    expect(mockNavigate).toHaveBeenCalledWith('/login', {
      state: {
        from: '/services',
        message: 'Inicia sesión para contratar Fumigación Agrícola.',
      },
    });
  });

  test('permite a un cliente agregar una variante de servicio al carrito', async () => {
    useSesion.mockReturnValue({ usuario: { id: 8 }, rol: 'cliente' });
    getProductos.mockResolvedValue(serviciosMock);
    getProducto.mockResolvedValue(detalleFumigacionMock);

    render(<Services />);
    await screen.findAllByText('Fumigación Agrícola');

    fireEvent.click(
      screen.getByRole('button', { name: 'Cotizar Servicio Fumigación Agrícola' })
    );

    // Espera a que cargue la variante y agrega al carrito
    await screen.findByText(/FUM-HECT/i);
    fireEvent.click(screen.getByRole('button', { name: /Agregar al carrito/i }));

    await waitFor(() => {
      expect(agregarMock).toHaveBeenCalledWith(201, 1);
    });
    expect(await screen.findByText('Servicio agregado al carrito.')).toBeTruthy();
  });
});