import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminDashboard from './AdminDashboard';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar usuario y estado de carga
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Mock del SectionHeading compartido para aislar el renderizado del dashboard
vi.mock('../../components/ui', () => ({
  SectionHeading: ({ title }) => <h2>{title}</h2>,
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
    LineChart: Stub,
    Line: Stub,
    XAxis: Stub,
    YAxis: Stub,
    CartesianGrid: Stub,
    Tooltip: Stub,
    Legend: Stub,
  };
});

// Datos simulados: 3 usuarios, con estado y roles variados
const usuariosMock = [
  { id: 1, estado_nombre: 'Activa', roles: ['Cliente'], date_joined: '2026-06-15' },
  { id: 2, estado_nombre: 'Activa', roles: ['Piloto'], date_joined: '2026-08-10' },
  { id: 3, estado_nombre: 'Inactiva', roles: ['Cliente'], date_joined: '2026-09-05' },
];

// Datos simulados: 7 productos variados por tipo y categoría (ninguno destacado)
const productosMock = [
  { id: 1, tipo_producto: 'ARTICULO', categoria: 'Drones', es_destacado: false },
  { id: 2, tipo_producto: 'SERVICIO', categoria: 'Fotografía', es_destacado: false },
  { id: 3, tipo_producto: 'SERVICIO', categoria: 'Topografía', es_destacado: false },
  { id: 4, tipo_producto: 'ARTICULO', categoria: 'Drones', es_destacado: false },
  { id: 5, tipo_producto: 'SUSCRIPCION', categoria: 'Premium', es_destacado: false },
  { id: 6, tipo_producto: 'SERVICIO', categoria: 'Fotografía', es_destacado: false },
  { id: 7, tipo_producto: 'ARTICULO', categoria: 'Accesorios', es_destacado: false },
];

// Datos simulados: 4 categorías (solo importa la longitud)
const categoriasMock = [
  { id: 1, nombre: 'Drones' },
  { id: 2, nombre: 'Fotografía' },
  { id: 3, nombre: 'Topografía' },
  { id: 4, nombre: 'Accesorios' },
];

// Datos simulados: 2 reseñas con calificaciones 5 y 4 → promedio 4.5
const reseniasMock = [
  { id: 1, calificacion: 5, fecha_resenia: '2026-09-12' },
  { id: 2, calificacion: 4, fecha_resenia: '2026-10-03' },
];

describe('AdminDashboard', () => {
  beforeEach(() => {
    // Limpia mocks y prepara un usuario admin autenticado antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
    useSesion.mockReturnValue({
      usuario: { first_name: 'Ana', last_name: 'Martínez' },
      cargando: false,
    });
  });

  test('muestra el loader y no el panel cuando la sesión o la carga siguen pendientes', async () => {
    // Fuerza el estado de carga de la sesión a true
    useSesion.mockReturnValue({ usuario: null, cargando: true });
    // Simula un fetch que devuelve arreglos vacíos
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => ({
      ok: true,
      json: async () => [],
    }));

    render(<AdminDashboard />);

    // El panel no debe estar visible mientras carga
    expect(screen.queryByText('Panel de Administración')).toBeNull();
  });

  test('renderiza el panel con métricas en cero cuando no hay datos disponibles', async () => {
    // Simula respuestas vacías para todos los endpoints
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/auth/clientes/activos/')) {
        return { ok: true, json: async () => ({ total: 0 }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<AdminDashboard />);

    // Verifica saludo personalizado al admin y las etiquetas de tarjetas
    expect(await screen.findByText('Panel de Administración')).toBeTruthy();
    expect(screen.getByText(/Resumen global de Ana Martínez/i)).toBeTruthy();
    expect(screen.getByText('Total Usuarios')).toBeTruthy();
    expect(screen.getByText('Clientes Activos')).toBeTruthy();
    expect(screen.getByText('Total Productos')).toBeTruthy();
    expect(screen.getByText('Categorías')).toBeTruthy();
    expect(screen.getByText('Reseñas')).toBeTruthy();

    // Con 0 reseñas, el promedio mostrado en la tarjeta debe ser 0.0★
    expect(screen.getByText('Promedio 0.0★')).toBeTruthy();
  });

  test('calcula y muestra correctamente las métricas globales con datos mixtos', async () => {
    // Simula los endpoints con los datos mock (arrays; el fetch paginado los acepta tal cual)
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/usuarios/')) return { ok: true, json: async () => usuariosMock };
      if (url.includes('/catalogo/productos/')) return { ok: true, json: async () => productosMock };
      if (url.includes('/catalogo/categorias/')) return { ok: true, json: async () => categoriasMock };
      if (url.includes('/catalogo/resenias/')) return { ok: true, json: async () => reseniasMock };
      if (url.includes('/auth/clientes/activos/')) return { ok: true, json: async () => ({ total: 5 }) };
      return { ok: false };
    });

    render(<AdminDashboard />);

    // Espera el renderizado del panel
    expect(await screen.findByText('Panel de Administración')).toBeTruthy();

    // Verifica los conteos únicos esperados (3 usuarios, 5 clientes activos, 7 productos, 4 categorías)
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();

    // Verifica los subtítulos de las tarjetas que derivan de los datos
    expect(screen.getByText('Registrados en el sistema')).toBeTruthy();
    expect(screen.getByText('Con estado activo')).toBeTruthy();
    expect(screen.getByText('0 destacados')).toBeTruthy();
    expect(screen.getByText('En el catálogo')).toBeTruthy();

    // Con calificaciones 5 y 4, el promedio debe ser 4.5★
    expect(screen.getByText('Promedio 4.5★')).toBeTruthy();
  });

  test('renderiza los títulos de las secciones analíticas principales', async () => {
    // Simula respuestas vacías para todos los endpoints
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/auth/clientes/activos/')) {
        return { ok: true, json: async () => ({ total: 0 }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<AdminDashboard />);

    // Verifica los encabezados de sección del dashboard
    expect(await screen.findByText('Análisis de Usuarios')).toBeTruthy();
    expect(screen.getByText('Análisis del Catálogo')).toBeTruthy();
    expect(screen.getByText('Análisis de Reseñas')).toBeTruthy();
  });

  test('actualiza el subtítulo del gráfico de usuarios al cambiar el periodo a "Día"', async () => {
    // Simula los endpoints con los datos mock
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/usuarios/')) return { ok: true, json: async () => usuariosMock };
      if (url.includes('/catalogo/productos/')) return { ok: true, json: async () => productosMock };
      if (url.includes('/catalogo/categorias/')) return { ok: true, json: async () => categoriasMock };
      if (url.includes('/catalogo/resenias/')) return { ok: true, json: async () => reseniasMock };
      if (url.includes('/auth/clientes/activos/')) return { ok: true, json: async () => ({ total: 5 }) };
      return { ok: false };
    });

    render(<AdminDashboard />);
    expect(await screen.findByText('Registros de Usuarios')).toBeTruthy();

    // Por defecto ambos gráficos de tiempo muestran "Últimos 6 meses"
    expect(screen.getAllByText('Últimos 6 meses').length).toBe(2);

    // Haz clic en "Día" del primer selector (usuarios)
    fireEvent.click(screen.getAllByRole('button', { name: 'Día' })[0]);

    // Tras el cambio, solo un gráfico debe mostrar "Últimos 14 días"
    await waitFor(() => {
      expect(screen.getAllByText('Últimos 14 días').length).toBe(1);
      expect(screen.getAllByText('Últimos 6 meses').length).toBe(1);
    });
  });
});