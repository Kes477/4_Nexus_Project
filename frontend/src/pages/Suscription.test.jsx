import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Suscription } from './Suscription';
import { getProductos } from '../api/droneService';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar redirección a login con el plan seleccionado
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Simula el servicio de catálogo para controlar los planes de suscripción
vi.mock('../api/droneService', () => ({
  getProductos: vi.fn(),
}));

// Simula Navbar y Footer para aislar la página de suscripciones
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

// Simula ServiceCard para probar selección de plan y apertura del modal
vi.mock('../components/domain/Card', () => ({
  ServiceCard: ({ service, onSuscribir }) => (
    <div data-testid={`sub-card-${service.id}`}>
      <span>{service.title}</span>
      <span>
        {service.price}
        {service.period}
      </span>
      <button type="button" onClick={onSuscribir}>
        Elegir {service.title}
      </button>
    </div>
  ),
}));

// Datos simulados de planes de suscripción y un equipo excluido
const planesMock = [
  {
    id: 101,
    nombre: 'Plan Básico Mensual',
    descripcion: 'Soporte técnico y reportes mensuales.',
    tipo_producto: 'SUSCRIPCION',
    precio_desde: '2500',
    es_destacado: false,
    suscripcion: { periodo_facturacion_dias: 30 },
    especificaciones: [{ clave_espec: 'Soporte en horario laboral' }],
  },
  {
    id: 102,
    nombre: 'Plan Corporativo Anual',
    descripcion: 'Cobertura total para flotas y operaciones.',
    tipo_producto: 'SUSCRIPCION',
    precio_desde: '24000',
    es_destacado: true,
    suscripcion: { periodo_facturacion_dias: 365 },
    especificaciones: [{ clave_espec: 'Atención prioritaria 24/7' }],
  },
  {
    id: 103,
    nombre: 'DJI Agras T40',
    tipo_producto: 'ARTICULO',
    precio_desde: '250000',
  },
];

describe('Suscription', () => {
  beforeEach(() => {
    // Limpia mocks y navegación antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
  });

  test('filtra planes por búsqueda, excluye artículos y limpia filtros', async () => {
    getProductos.mockResolvedValue(planesMock);

    render(<Suscription />);

    // Verifica que carguen las suscripciones y se excluyan artículos
    expect(await screen.findByText('Plan Básico Mensual')).toBeTruthy();
    expect(screen.getByText('Plan Corporativo Anual')).toBeTruthy();
    expect(screen.queryByText('DJI Agras T40')).toBeNull();
    expect(screen.getByText('2 planes encontrados')).toBeTruthy();

    // Filtra por texto y verifica que desaparezca el otro plan
    fireEvent.change(screen.getByPlaceholderText('Buscar plan...'), {
      target: { value: 'Corporativo' },
    });
    expect(screen.queryByTestId('sub-card-101')).toBeNull();
    expect(screen.getByText('1 plan encontrado')).toBeTruthy();

    // Limpia filtros
    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByText('2 planes encontrados')).toBeTruthy();
  });

  test('abre el modal de beneficios del plan y redirige a login con el estado del plan', async () => {
    getProductos.mockResolvedValue(planesMock);

    render(<Suscription />);
    await screen.findByText('Plan Corporativo Anual');

    // Abre el modal del plan corporativo
    fireEvent.click(
      screen.getByRole('button', { name: 'Elegir Plan Corporativo Anual' })
    );
    expect(
      screen.getByRole('dialog', { name: 'Plan Corporativo Anual' })
    ).toBeTruthy();
    expect(screen.getByText('Atención prioritaria 24/7')).toBeTruthy();

    // Pulsa Suscribirse dentro del modal y verifica navegación con state
    fireEvent.click(screen.getByRole('button', { name: /Suscribirse/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/login', {
        state: {
          from: '/cliente/suscripciones',
          suscripcionId: 102,
          suscripcionNombre: 'Plan Corporativo Anual',
          message:
            'Inicia sesión para suscribirte al plan Plan Corporativo Anual.',
        },
      });
    });
  });

  test('muestra estado de error y botón reintentar cuando falla getProductos', async () => {
    getProductos.mockRejectedValue(new Error('Error de red'));

    render(<Suscription />);

    expect(
      await screen.findByText('No pudimos cargar los planes')
    ).toBeTruthy();
    expect(
      screen.getByText('No pudimos cargar los planes. Intenta nuevamente.')
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});