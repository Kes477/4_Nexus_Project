import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LandingPage from './LandingPage';
import { getProductos } from '../api/droneService';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar navegación desde los CTAs de la landing
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Simula el servicio de productos para cargar suscripciones, equipos y servicios
vi.mock('../api/droneService', () => ({
  getProductos: vi.fn(),
}));

// Simula Navbar y Footer para aislar el contenido de LandingPage
vi.mock('../components/layout', () => ({
  Navbar: () => <nav data-testid="navbar">Navbar</nav>,
  Footer: () => <footer data-testid="footer">Footer</footer>,
}));

// Simula Button para controlar clicks en acciones del hero y contacto
vi.mock('../components/ui', () => ({
  Button: ({ children, onClick, type = 'button' }) => (
    <button type={type} onClick={onClick}>
      {children}
    </button>
  ),
}));

// Simula ServiceCard y ProductCard para probar pestañas y acciones del catálogo
vi.mock('../components/domain/Card', () => ({
  ServiceCard: ({ service, onSuscribir }) => (
    <div data-testid={`sub-${service.id}`}>
      <span>{service.title}</span>
      <span>
        {service.price}
        {service.period}
      </span>
      <button type="button" onClick={() => onSuscribir(service)}>
        Suscribirse a {service.title}
      </button>
    </div>
  ),
  ProductCard: ({ product, onCotizar, buttonLabel }) => (
    <div data-testid={`prod-${product.id}`}>
      <span>{product.name}</span>
      <span>{product.price}</span>
      <button type="button" onClick={() => onCotizar(product)}>
        {buttonLabel || 'Cotizar'} {product.name}
      </button>
    </div>
  ),
}));

// Datos simulados para las 3 pestañas del catálogo en la landing
const productosLandingMock = [
  {
    id: 1,
    nombre: 'Plan Operativo',
    tipo_producto: 'SUSCRIPCION',
    precio_desde: '5000',
    suscripcion: { periodo_facturacion_dias: 30 },
    especificaciones: [{ clave_espec: 'Telemetría en vivo' }],
  },
  {
    id: 2,
    nombre: 'DJI Mavic 3 Thermal',
    tipo_producto: 'ARTICULO',
    marca: 'DJI',
    precio_desde: '95000',
  },
  {
    id: 3,
    nombre: 'Inspección Térmica',
    tipo_producto: 'SERVICIO',
    precio_desde: '7500',
  },
];

describe('LandingPage', () => {
  beforeEach(() => {
    // Limpia mocks y restablece hash antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    window.location.hash = '';
  });

  test('muestra suscripciones por defecto y permite cambiar a Equipos y Servicios', async () => {
    getProductos.mockResolvedValue(productosLandingMock);

    render(<LandingPage />);

    // Verifica que cargue la pestaña Suscripciones por defecto
    expect(await screen.findByText('Plan Operativo')).toBeTruthy();
    expect(screen.getByText('L 5,000/mes')).toBeTruthy();

    // Cambia a Equipos y comprueba navegación a /catalog
    fireEvent.click(screen.getByRole('button', { name: 'Equipos' }));
    expect(screen.getByText('DJI Mavic 3 Thermal')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Ver todos los equipos/i })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/catalog');

    // Cambia a Servicios y comprueba navegación a /services
    fireEvent.click(screen.getByRole('button', { name: 'Servicios' }));
    expect(screen.getByText('Inspección Térmica')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Ver todos los servicios/i })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/services');
  });

  test('navega a formulario de contacto o login desde los botones de acción', async () => {
    getProductos.mockResolvedValue(productosLandingMock);

    render(<LandingPage />);
    await screen.findByText('Plan Operativo');

    // Botón Enviar una consulta -> /formulario-contacto
    fireEvent.click(
      screen.getByRole('button', { name: 'Enviar una consulta' })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/formulario-contacto');

    // Suscribirse en plan -> /login
    fireEvent.click(
      screen.getByRole('button', { name: 'Suscribirse a Plan Operativo' })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/login');

    // Botón Contactar con 4 Nexus -> /formulario-contacto
    fireEvent.click(
      screen.getByRole('button', { name: 'Contactar con 4 Nexus' })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/formulario-contacto');
  });
});