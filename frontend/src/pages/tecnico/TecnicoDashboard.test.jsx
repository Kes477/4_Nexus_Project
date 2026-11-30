import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TecnicoDashboard from './TecnicoDashboard';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar los datos del técnico y estado de carga
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula SectionHeading para aislar el renderizado del dashboard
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

// Datos simulados de órdenes de reparación en distintos estados
const ordenesMock = [
  {
    id: 1,
    estado: 'RECIBIDA',
    equipo_detalle: { marca: 'DJI', modelo: 'Mavic 3' },
    fecha_recepcion: '2026-11-10T10:00:00Z',
    fecha_cierre: null,
    cliente_nombre: 'Cliente Uno',
  },
  {
    id: 2,
    estado: 'EN_REPARACION',
    equipo_detalle: { marca: 'Autel', modelo: 'EVO Lite+' },
    fecha_recepcion: '2026-11-12T10:00:00Z',
    fecha_cierre: null,
    cliente_nombre: 'Cliente Dos',
  },
  {
    id: 3,
    estado: 'FINALIZADA',
    equipo_detalle: { marca: 'DJI', modelo: 'Mini 4 Pro' },
    fecha_recepcion: '2026-11-05T10:00:00Z',
    fecha_cierre: '2026-11-15T10:00:00Z',
    cliente_nombre: 'Cliente Tres',
  },
  {
    id: 4,
    estado: 'CANCELADA',
    equipo_detalle: { marca: 'Skydio', modelo: 'X10' },
    fecha_recepcion: '2026-11-08T10:00:00Z',
    fecha_cierre: null,
    cliente_nombre: 'Cliente Cuatro',
  },
];

describe('TecnicoDashboard', () => {
  beforeEach(() => {
    // Limpia mocks y configura sesión por defecto antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-tecnico');
    useSesion.mockReturnValue({
      usuario: { first_name: 'Carlos', last_name: 'Sosa' },
      cargando: false,
    });
  });

  test('muestra estado vacío cuando el técnico no tiene órdenes asignadas', async () => {
    // Simula respuesta vacía desde la API de órdenes
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    render(<TecnicoDashboard />);

    // Verifica saludo personalizado y mensaje sin órdenes asignadas
    expect(await screen.findByText('Bienvenido, Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('Sin órdenes asignadas')).toBeTruthy();
  });

  test('calcula métricas globales por estado y muestra secciones de análisis', async () => {
    // Simula 4 órdenes: 2 en proceso, 1 completada y 1 cancelada
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ordenesMock,
    });

    render(<TecnicoDashboard />);

    // Verifica los valores de las 4 tarjetas de resumen y secciones principales
    expect(await screen.findByText('Total Órdenes')).toBeTruthy();
    expect(screen.getAllByText('4').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('2').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('Análisis Global de Reparaciones')).toBeTruthy();
    expect(screen.getByText('Rendimiento y Tiempos')).toBeTruthy();
  });

  test('actualiza el subtítulo del historial al cambiar el selector de periodo', async () => {
    // Simula órdenes para habilitar las gráficas y el selector de periodo
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ordenesMock,
    });

    render(<TecnicoDashboard />);
    expect((await screen.findAllByText('Últimos 6 meses')).length).toBeGreaterThanOrEqual(1);

    // Cambia el periodo a Año y comprueba el nuevo subtítulo
    fireEvent.click(screen.getAllByRole('button', { name: 'Año' })[0]);

    await waitFor(() => {
      expect(screen.getAllByText('Últimos 5 años').length).toBeGreaterThanOrEqual(1);
    });
  });
});