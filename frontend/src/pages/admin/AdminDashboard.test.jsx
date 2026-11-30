import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';
import { useSesion } from '../../hooks/useSesion';

vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

vi.mock('../../components/ui', () => ({
  SectionHeading: ({ title }) => <h2>{title}</h2>,
}));

vi.mock('recharts', () => {
  const Stub = ({ children }) => <div>{children}</div>;
  return {
    ResponsiveContainer: Stub,
    BarChart: Stub,
    Bar: Stub,
    PieChart: Stub,
    Pie: Stub,
    Cell: Stub,
    LineChart: Stub,
    Line: Stub,
    AreaChart: Stub,
    Area: Stub,
    LabelList: Stub,
    XAxis: Stub,
    YAxis: Stub,
    CartesianGrid: Stub,
    Tooltip: Stub,
    Legend: Stub,
  };
});

const usuariosMock = [
  { id: 1, estado_nombre: 'Activa', roles: ['Cliente'], date_joined: '2026-06-15' },
  { id: 2, estado_nombre: 'Activa', roles: ['Piloto'], date_joined: '2026-08-10' },
  { id: 3, estado_nombre: 'Inactiva', roles: ['Cliente'], date_joined: '2026-09-05' },
];

const productosMock = [
  { id: 1, tipo_producto: 'ARTICULO', categoria: 'Drones', activo: true, es_destacado: false },
  { id: 2, tipo_producto: 'SERVICIO', categoria: 'Fotografía', activo: true, es_destacado: false },
  { id: 3, tipo_producto: 'SERVICIO', categoria: 'Topografía', activo: false, es_destacado: false },
  { id: 4, tipo_producto: 'ARTICULO', categoria: 'Drones', activo: true, es_destacado: false },
  { id: 5, tipo_producto: 'SUSCRIPCION', categoria: 'Premium', activo: true, es_destacado: false },
  { id: 6, tipo_producto: 'SERVICIO', categoria: 'Fotografía', activo: false, es_destacado: false },
  { id: 7, tipo_producto: 'ARTICULO', categoria: 'Accesorios', activo: true, es_destacado: false },
];

const categoriasMock = [
  { id: 1, nombre: 'Drones' },
  { id: 2, nombre: 'Fotografía' },
  { id: 3, nombre: 'Topografía' },
  { id: 4, nombre: 'Accesorios' },
];

const reseniasMock = [
  { id: 1, calificacion: 5, fecha_resenia: '2026-09-12' },
  { id: 2, calificacion: 4, fecha_resenia: '2026-10-03' },
];

describe('AdminDashboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
    useSesion.mockReturnValue({
      usuario: { first_name: 'Ana', last_name: 'Martínez' },
      cargando: false,
    });
  });

  test('muestra el loader y no el panel cuando la sesión o la carga siguen pendientes', async () => {
    useSesion.mockReturnValue({ usuario: null, cargando: true });
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({
      ok: true,
      json: async () => [],
    }));

    render(<AdminDashboard />);

    expect(screen.queryByText('Panel de Administración')).toBeNull();
  });

  test('renderiza el panel con métricas en cero cuando no hay datos disponibles', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/auth/clientes/activos/')) {
        return { ok: true, json: async () => ({ total: 0 }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<AdminDashboard />);

    expect(await screen.findByText('Panel de Administración')).toBeTruthy();
    expect(screen.getByText(/Ana Martínez/i)).toBeTruthy();
    expect(screen.getByText('Total Usuarios')).toBeTruthy();
    expect(screen.getByText('Clientes Activos')).toBeTruthy();
    expect(screen.getByText('Productos Catálogo')).toBeTruthy();
    expect(screen.getByText('Categorías')).toBeTruthy();
    expect(screen.getByText('Reseñas')).toBeTruthy();

    expect(screen.getByText(/Promedio 0\.0 ★/i)).toBeTruthy();
  });

  test('calcula y muestra correctamente las métricas globales con datos mixtos', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/usuarios/')) return { ok: true, json: async () => usuariosMock };
      if (url.includes('/catalogo/productos/')) return { ok: true, json: async () => productosMock };
      if (url.includes('/catalogo/categorias/')) return { ok: true, json: async () => categoriasMock };
      if (url.includes('/catalogo/resenias/')) return { ok: true, json: async () => reseniasMock };
      if (url.includes('/auth/clientes/activos/')) return { ok: true, json: async () => ({ total: 5 }) };
      return { ok: false };
    });

    render(<AdminDashboard />);

    expect(await screen.findByText('Panel de Administración')).toBeTruthy();

    expect(screen.getAllByText('3').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('5').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);

    expect(screen.getByText('Cuentas registradas')).toBeTruthy();
    expect(screen.getByText('0 destacados')).toBeTruthy();
    expect(screen.getByText('Segmentos activos')).toBeTruthy();

    expect(screen.getByText(/Promedio 4\.5 ★/i)).toBeTruthy();
  });

  test('renderiza los títulos de las secciones analíticas principales', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/auth/clientes/activos/')) {
        return { ok: true, json: async () => ({ total: 0 }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<AdminDashboard />);

    expect(await screen.findByText('Usuarios por Rol')).toBeTruthy();
    expect(screen.getByText('Productos por Tipo y Estado')).toBeTruthy();
    expect(screen.getByText('Reseñas en el Tiempo')).toBeTruthy();
  });

  test('actualiza el subtítulo del gráfico de reseñas al cambiar el periodo a "Día"', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/usuarios/')) return { ok: true, json: async () => usuariosMock };
      if (url.includes('/catalogo/productos/')) return { ok: true, json: async () => productosMock };
      if (url.includes('/catalogo/categorias/')) return { ok: true, json: async () => categoriasMock };
      if (url.includes('/catalogo/resenias/')) return { ok: true, json: async () => reseniasMock };
      if (url.includes('/auth/clientes/activos/')) return { ok: true, json: async () => ({ total: 5 }) };
      return { ok: false };
    });

    render(<AdminDashboard />);
    expect(await screen.findByText('Reseñas en el Tiempo')).toBeTruthy();

    expect(screen.getByText('Últimos 6 meses')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Día' }));

    await waitFor(() => {
      expect(screen.getByText('Últimos 14 días')).toBeTruthy();
      expect(screen.queryByText('Últimos 6 meses')).toBeNull();
    });
  });
});