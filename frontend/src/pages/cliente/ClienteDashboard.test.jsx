import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ClienteDashboard } from './ClienteDashboard';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar datos del usuario y estado de carga
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el renderizado del dashboard
vi.mock('../../components/ui', () => ({
  SectionHeading: ({ title }) => <h2>{title}</h2>,
  Button: ({ children, onClick }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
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

// Simula Recharts para evitar problemas de dimensiones SVG en jsdom
vi.mock('recharts', () => {
  const Stub = ({ children }) => <div>{children}</div>;
  return {
    ResponsiveContainer: Stub,
    BarChart: Stub,
    Bar: Stub,
    PieChart: Stub,
    Pie: Stub,
    Cell: Stub,
    AreaChart: Stub,
    Area: Stub,
    RadarChart: Stub,
    Radar: Stub,
    PolarGrid: Stub,
    PolarAngleAxis: Stub,
    PolarRadiusAxis: Stub,
    XAxis: Stub,
    YAxis: Stub,
    CartesianGrid: Stub,
    Tooltip: Stub,
    Legend: Stub,
  };
});

// Datos simulados del catálogo de servicios y misiones del cliente
const catalogoServiciosMock = [
  { id: 10, precio_desde: '3500.00' },
  { id: 20, precio_desde: '5000.00' },
];

const misionesClienteMock = [
  {
    id: 1,
    producto: 10,
    categoria: 'Fotografía Aérea',
    estado: 'COMPLETADA',
    fecha_programada: '2026-11-10',
    piloto_nombre: 'Carlos Sosa',
  },
  {
    id: 2,
    producto: 20,
    categoria: 'Topografía',
    estado: 'EN_CURSO',
    fecha_programada: '2026-11-15',
    piloto_nombre: 'Ana López',
  },
  {
    id: 3,
    producto: 10,
    categoria: 'Fotografía Aérea',
    estado: 'PENDIENTE',
    fecha_programada: '2026-11-20',
    piloto_nombre: 'Carlos Sosa',
  },
];

describe('ClienteDashboard', () => {
  beforeEach(() => {
    // Limpia mocks y prepara usuario autenticado antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
    useSesion.mockReturnValue({
      usuario: { first_name: 'Carlos', last_name: 'Sosa' },
      cargando: false,
    });
  });

  test('muestra estado vacío cuando el cliente no tiene servicios contratados', async () => {
    // Simula respuestas vacías para catálogo, misiones e historial
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/catalogo/productos/')) {
        return { ok: true, json: async () => [] };
      }
      if (url.includes('/pilotos/misiones/')) {
        return { ok: true, json: async () => [] };
      }
      if (url.includes('/auth/historial-servicios/')) {
        return { ok: true, json: async () => [] };
      }
      return { ok: false };
    });

    render(<ClienteDashboard />);

    // Verifica saludo y estado vacío sin gráficas
    expect(await screen.findByText('Bienvenido, Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('Sin servicios activos')).toBeTruthy();
  });

  test('calcula métricas globales, inversión total y cambia pestañas de categoría', async () => {
    // Simula catálogo y 3 misiones (1 completada, 2 en proceso, inversión L 12,000)
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/catalogo/productos/')) {
        return { ok: true, json: async () => catalogoServiciosMock };
      }
      if (url.includes('/pilotos/misiones/')) {
        return { ok: true, json: async () => misionesClienteMock };
      }
      if (url.includes('/auth/historial-servicios/')) {
        return { ok: true, json: async () => [] };
      }
      return { ok: false };
    });

    render(<ClienteDashboard />);

    // Verifica los indicadores principales y pestañas de categorías únicas
    expect(await screen.findByText('Total Servicios')).toBeTruthy();
    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/L 12,000/).length).toBeGreaterThanOrEqual(1);

    const tabTopografia = screen.getByRole('button', { name: 'Topografía' });
    fireEvent.click(tabTopografia);
    expect(tabTopografia.getAttribute('aria-pressed')).toBe('true');
  });

  test('actualiza títulos y subtítulos al cambiar el periodo en los gráficos', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/catalogo/productos/')) {
        return { ok: true, json: async () => catalogoServiciosMock };
      }
      if (url.includes('/pilotos/misiones/')) {
        return { ok: true, json: async () => misionesClienteMock };
      }
      if (url.includes('/auth/historial-servicios/')) {
        return { ok: true, json: async () => [] };
      }
      return { ok: false };
    });

    render(<ClienteDashboard />);
    expect((await screen.findAllByText('Historial Mensual')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Inversión Mensual').length).toBeGreaterThanOrEqual(1);

    // Selecciona Día en el primer selector de periodo
    fireEvent.click(screen.getAllByRole('button', { name: 'Día' })[0]);

    await waitFor(() => {
      expect(screen.getAllByText('Historial Diario').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Inversión Diaria').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('Últimos 14 días').length).toBeGreaterThanOrEqual(1);
    });
  });
});