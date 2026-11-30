import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PilotoDashboard from './PilotoDashboard';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar el nombre del piloto
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula componentes UI compartidos
vi.mock('../../components/ui', () => ({
  SectionHeading: ({ title }) => <h2>{title}</h2>,
}));

// Simula Recharts para evitar problemas de dimensiones en jsdom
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
    Tooltip: Stub,
    Legend: Stub,
  };
});

// Datos simulados para resumen, misiones, facturación e historial
const resumenPersonalMock = {
  modo: 'PERSONAL',
  categorias: [{ id: 'fotografia', metricas: { reputacion: 4.8 } }],
};

const misionesPersonalMock = [
  {
    id: 10,
    estado: 'COMPLETADA',
    categoria: 'fotografia',
    fecha_creacion: '2026-11-10T08:00:00Z',
    fecha_cierre: '2026-11-10T10:30:00Z',
    capturas_generadas: 120,
    distancia_km: 5.4,
    dron_asignado: 'DJI Air 3',
  },
  {
    id: 11,
    estado: 'PENDIENTE',
    categoria: 'fotografia',
    fecha_creacion: '2026-11-12T08:00:00Z',
    fecha_cierre: null,
    capturas_generadas: 50,
    distancia_km: 2.0,
    dron_asignado: 'DJI Mini 4',
  },
];

const resumenTercerosMock = {
  modo: 'TERCEROS',
  reputacion: 4.9,
  categorias: [{ id: 'topografia' }],
};

const misionesTercerosMock = [
  {
    id: 20,
    estado: 'COMPLETADA',
    categoria: 'topografia',
    fecha_creacion: '2026-11-15T09:00:00Z',
    fecha_cierre: '2026-11-15T12:00:00Z',
    capturas_generadas: 300,
    distancia_km: 12.0,
    dron_asignado: 'Matrice 350 RTK',
  },
];

const facturacionMock = [
  {
    id: 1,
    mision_id: 20,
    categoria: 'topografia',
    fecha: '2026-11-15',
    monto: 4500,
  },
];

const historialMock = [
  {
    id: 20,
    cliente_nombre: 'Constructora Valle',
    tipo_servicio: 'topografia',
    fecha_cierre: '2026-11-15T12:00:00Z',
  },
];

describe('PilotoDashboard', () => {
  beforeEach(() => {
    // Limpia mocks, almacenamiento local y define usuario por defecto
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
    useSesion.mockReturnValue({
      usuario: { first_name: 'Carlos', last_name: 'Sosa' },
    });
  });

  test('muestra estado vacío cuando no existen categorías registradas', async () => {
    // Simula respuestas vacías para modo personal
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/resumen/')) {
        return { ok: true, json: async () => ({ modo: 'PERSONAL', categorias: [] }) };
      }
      return { ok: true, json: async () => [] };
    });

    render(<PilotoDashboard />);

    // Verifica saludo personalizado y mensaje de actividad vacía
    expect(await screen.findByText('Bienvenido, Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('Sin categorías de actividad en este modo')).toBeTruthy();
  });

  test('calcula KPIs personales solo con misiones completadas', async () => {
    // Simula datos personales con una misión completada y otra pendiente
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/resumen/')) {
        return { ok: true, json: async () => resumenPersonalMock };
      }
      return { ok: true, json: async () => misionesPersonalMock };
    });

    render(<PilotoDashboard />);

    // Comprueba horas (2.5 h), capturas (120), distancia (5.4 km) y misiones (1)
    expect(await screen.findByText('2.5 h')).toBeTruthy();
    expect(screen.getByText('120')).toBeTruthy();
    expect(screen.getByText('5.4 km')).toBeTruthy();
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Volumen por Categoría')).toBeTruthy();
  });

  test('cambia a modo Servicios a Terceros y muestra métricas comerciales', async () => {
    // Simula endpoints de modo personal y de modo terceros
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('modo=PERSONAL')) {
        return { ok: true, json: async () => resumenPersonalMock };
      }
      if (url.includes('tipo_mision=PERSONAL')) {
        return { ok: true, json: async () => misionesPersonalMock };
      }
      if (url.includes('modo=TERCEROS')) {
        return { ok: true, json: async () => resumenTercerosMock };
      }
      if (url.includes('tipo_mision=TERCEROS')) {
        return { ok: true, json: async () => misionesTercerosMock };
      }
      if (url.includes('/facturacion/')) {
        return { ok: true, json: async () => facturacionMock };
      }
      if (url.includes('/historial/')) {
        return { ok: true, json: async () => historialMock };
      }
      return { ok: false };
    });

    render(<PilotoDashboard />);
    await screen.findByText('2.5 h');

    // Cambia a la pestaña de Servicios a Terceros
    fireEvent.click(screen.getByRole('button', { name: 'Servicios a Terceros' }));

    // Verifica subtítulo comercial, ingresos totales, reputación y top clientes
    expect(
      await screen.findByText('Resumen comercial de facturación, historial de calificaciones y clientes.')
    ).toBeTruthy();
    expect(screen.getAllByText('L. 4,500').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('4.9')).toBeTruthy();
    expect(screen.getByText('Top 5 Clientes')).toBeTruthy();
  });

  test('actualiza el subtítulo de tendencia al cambiar el selector de periodo', async () => {
    // Simula datos personales básicos para probar los botones Día, Mes y Año
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/resumen/')) {
        return { ok: true, json: async () => resumenPersonalMock };
      }
      return { ok: true, json: async () => misionesPersonalMock };
    });

    render(<PilotoDashboard />);
    await screen.findByText('Últimos 6 meses');

    // Selecciona el filtro Día en el selector de periodo
    fireEvent.click(screen.getAllByRole('button', { name: 'Día' })[0]);

    await waitFor(() => {
      expect(screen.getByText('Últimos 14 días')).toBeTruthy();
      expect(screen.getByText('Misiones Diarias')).toBeTruthy();
    });
  });
});