import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClienteSuscripciones } from './ClienteSuscripciones';
import { getProductos } from '../../api/droneService';

// Simula el servicio de productos para controlar los planes de suscripción
vi.mock('../../api/droneService', () => ({
  getProductos: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el flujo de suscripciones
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
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div>
      {tabs.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={index === activeTab}
          onClick={() => onChange(index)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
}));

// Simula ServiceCard para probar la selección de un plan
vi.mock('../../components/domain/Card', () => ({
  ServiceCard: ({ service, onSuscribir }) => (
    <div data-testid={`plan-${service.id}`}>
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
}));

// Simula CheckoutComprarAhora para probar la compra directa del plan y el regreso
vi.mock('../../components/cliente/CheckoutComprarAhora', () => ({
  default: ({ producto, onBack, onSeguir, textoVolver, textoSeguir }) => (
    <div data-testid="checkout-suscripcion">
      <span>Checkout plan: {producto.nombre}</span>
      <button type="button" onClick={onBack}>
        {textoVolver || 'Volver'}
      </button>
      <button type="button" onClick={onSeguir}>
        {textoSeguir || 'Seguir'}
      </button>
    </div>
  ),
}));

// Simula MisSuscripciones para controlar el estado vacío o activo del cliente
vi.mock('../../components/cliente/MisSuscripciones', () => ({
  default: ({ onVerPlanes, onStatusChange }) => (
    <div data-testid="mis-suscripciones">
      <span>Vista Mis Suscripciones</span>
      <button type="button" onClick={() => onStatusChange(true)}>
        Marcar sin suscripciones
      </button>
      <button type="button" onClick={() => onStatusChange(false)}>
        Marcar con suscripciones
      </button>
      <button type="button" onClick={onVerPlanes}>
        Ver planes desde suscripciones
      </button>
    </div>
  ),
}));

// Datos simulados de suscripciones y otros tipos de producto a excluir
const planesMock = [
  {
    id: 10,
    nombre: 'Plan Pro Anual',
    descripcion: 'Cobertura operativa completa',
    tipo_producto: 'SUSCRIPCION',
    categoria: 'asistencia-tecnica',
    precio_desde: '12000',
    suscripcion: { periodo_facturacion_dias: 365 },
    caracteristicas: ['Soporte prioritario', 'Repuestos con descuento'],
  },
  {
    id: 11,
    nombre: 'Dron DJI Mavic 3',
    tipo_producto: 'ARTICULO',
    precio_desde: '45000',
  },
];

describe('ClienteSuscripciones', () => {
  beforeEach(() => {
    // Limpia mocks antes de cada prueba
    vi.restoreAllMocks();
  });

  test('muestra Planes primero cuando no hay suscripciones y permite cambiar a Mis Suscripciones', async () => {
    getProductos.mockResolvedValue(planesMock);

    render(<ClienteSuscripciones />);

    // Verifica que se muestre el plan de suscripción y se excluyan artículos
    expect(await screen.findByText('Plan Pro Anual')).toBeTruthy();
    expect(screen.queryByText('Dron DJI Mavic 3')).toBeNull();
    expect(screen.getByText('L 12,000/año')).toBeTruthy();

    // Cambia a la pestaña Mis Suscripciones
    fireEvent.click(screen.getByRole('button', { name: 'Mis Suscripciones' }));
    expect(screen.getByText('Vista Mis Suscripciones')).toBeTruthy();
  });

  test('abre el checkout al seleccionar un plan y vuelve a Mis Suscripciones al completar', async () => {
    getProductos.mockResolvedValue(planesMock);

    render(<ClienteSuscripciones />);
    await screen.findByText('Plan Pro Anual');

    // Selecciona el plan para abrir CheckoutComprarAhora
    fireEvent.click(
      screen.getByRole('button', { name: 'Suscribirse a Plan Pro Anual' })
    );
    expect(screen.getByText('Checkout plan: Plan Pro Anual')).toBeTruthy();

    // Completa el flujo y verifica que regrese a Mis Suscripciones
    fireEvent.click(
      screen.getByRole('button', { name: 'Ver mis suscripciones' })
    );
    expect(screen.getByText('Vista Mis Suscripciones')).toBeTruthy();
  });

  test('muestra alerta de error si falla la carga de planes', async () => {
    getProductos.mockRejectedValue(new Error('Fallo de red'));

    render(<ClienteSuscripciones />);

    // Verifica la alerta con el mensaje de error al cargar planes
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'No pudimos cargar los planes de suscripción.'
    );
  });
});