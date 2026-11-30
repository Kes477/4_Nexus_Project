import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Catalog from './Catalog';
import { getProducto, getProductos } from '../api/droneService';
import { useSesion } from '../hooks/useSesion';
import { useCarrito } from '../hooks/useCarrito';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar redirecciones a login, carrito y alquiler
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

// Simula Navbar y Footer para aislar la lógica del catálogo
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

// Simula ProductCard para probar apertura del detalle/cotización
vi.mock('../components/domain/Card', () => ({
  ProductCard: ({ product, onCotizar }) => (
    <div data-testid={`item-${product.id}`}>
      <span>{product.name}</span>
      <span>{product.category}</span>
      <span>{product.price}</span>
      <button type="button" onClick={onCotizar}>
        Ver opciones {product.name}
      </button>
    </div>
  ),
}));

// Datos simulados del catálogo con artículos y un servicio excluido
const productosMock = [
  {
    id: 1,
    nombre: 'DJI Mavic 3 Pro',
    tipo_producto: 'ARTICULO',
    marca: 'DJI',
    precio_desde: '45000',
    descripcion: 'Cámara Hasselblad con triple sensor.',
    imagen_principal: null,
  },
  {
    id: 2,
    nombre: 'Autel EVO II Pro',
    tipo_producto: 'ARTICULO',
    marca: 'Autel',
    precio_desde: '32000',
    descripcion: 'Sensor CMOS de 1 pulgada 6K.',
    imagen_principal: null,
  },
  {
    id: 3,
    nombre: 'Fumigación con Dron',
    tipo_producto: 'SERVICIO',
    marca: '4Nexus',
    precio_desde: '6000',
    descripcion: 'Servicio agrícola.',
  },
];

const detalleMavicMock = {
  id: 1,
  nombre: 'DJI Mavic 3 Pro',
  variantes: [
    {
      id: 10,
      sku: 'MAV3-COMBO',
      precio: 45000,
      precio_alquiler_dia: 1500,
      disponible: true,
      atributos: [{ valor_atributo: 'Fly More' }],
    },
  ],
};

describe('Catalog', () => {
  let agregarMock;

  beforeEach(() => {
    // Limpia mocks y prepara sesión anónima y carrito por defecto
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    agregarMock = vi.fn().mockResolvedValue({});
    useSesion.mockReturnValue({ usuario: null, rol: null });
    useCarrito.mockReturnValue({ agregar: agregarMock });
  });

  test('filtra artículos, busca por nombre, ordena y limpia filtros', async () => {
    getProductos.mockResolvedValue(productosMock);

    render(<Catalog />);

    // Verifica que carguen los artículos y se excluya el servicio
    expect(await screen.findByText('DJI Mavic 3 Pro')).toBeTruthy();
    expect(screen.getByText('Autel EVO II Pro')).toBeTruthy();
    expect(screen.queryByText('Fumigación con Dron')).toBeNull();
    expect(screen.getByText('2 drones encontrados')).toBeTruthy();

    // Busca por texto y comprueba contador singular
    fireEvent.change(screen.getByPlaceholderText('Buscar dron...'), {
      target: { value: 'Autel' },
    });
    expect(screen.queryByText('DJI Mavic 3 Pro')).toBeNull();
    expect(screen.getByText('1 dron encontrado')).toBeTruthy();

    // Limpia los filtros activos
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByText('2 drones encontrados')).toBeTruthy();
  });

  test('redirige a login si un usuario sin sesión intenta comprar desde el modal', async () => {
    getProductos.mockResolvedValue(productosMock);

    render(<Catalog />);
    await screen.findByText('DJI Mavic 3 Pro');

    // Abre el modal del producto y pulsa iniciar sesión para comprar
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver opciones DJI Mavic 3 Pro' })
    );
    expect(
      screen.getByRole('dialog', { name: 'DJI Mavic 3 Pro' })
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Inicia sesión para comprar/i })
    );

    expect(mockNavigate).toHaveBeenCalledWith('/login', {
      state: {
        from: '/catalog',
        message: 'Inicia sesión para comprar DJI Mavic 3 Pro.',
      },
    });
  });

  test('permite a un cliente agregar al carrito o navegar a alquilar una variante', async () => {
    useSesion.mockReturnValue({ usuario: { id: 5 }, rol: 'cliente' });
    getProductos.mockResolvedValue(productosMock);
    getProducto.mockResolvedValue(detalleMavicMock);

    render(<Catalog />);
    await screen.findByText('DJI Mavic 3 Pro');

    fireEvent.click(
      screen.getByRole('button', { name: 'Ver opciones DJI Mavic 3 Pro' })
    );

    // Espera a que cargue la variante y agrega 2 unidades al carrito
    await screen.findByText(/MAV3-COMBO/i);
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /Agregar al carrito/i }));

    await waitFor(() => {
      expect(agregarMock).toHaveBeenCalledWith(10, 2);
    });
    expect(
      await screen.findByText('Producto agregado al carrito.')
    ).toBeTruthy();

    // Navega a la vista de alquiler con el producto y variante elegida
    fireEvent.click(screen.getByRole('button', { name: 'Alquilar' }));
    expect(mockNavigate).toHaveBeenCalledWith('/cliente/alquilar', {
      state: {
        producto: { id: 1, nombre: 'DJI Mavic 3 Pro' },
        varianteId: '10',
      },
    });
  });
});