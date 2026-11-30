import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminReportes from './AdminReportes';
import { useSesion } from '../../hooks/useSesion';
import {
  obtenerReportes,
  obtenerReporte,
  descargarReporte,
} from '../../api/reporteService';

// Simula el hook de sesión para evitar que useSesion() devuelva null en CI
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula permisos de reportes usados en AdminReportes
vi.mock('../../config/permisos', () => ({
  PERMISOS: {
    EXPORTAR_REPORTES: 'EXPORTAR_REPORTES',
  },
}));

// Simula el servicio de reportes para controlar catálogo, datos y descargas
vi.mock('../../api/reporteService', () => ({
  obtenerReportes: vi.fn(),
  obtenerReporte: vi.fn(),
  descargarReporte: vi.fn(),
}));

// Simula el formateador de errores compartidos
vi.mock('../../utils/errores', () => ({
  primerError: vi.fn((err) => err?.message || 'Error al procesar solicitud.'),
}));

// Simula componentes UI compartidos para aislar la lógica de reportes
vi.mock('../../components/ui', () => ({
  SectionHeading: ({ eyebrow, title, description }) => (
    <header>
      {eyebrow && <span>{eyebrow}</span>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </header>
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div role="tablist">
      {tabs.map((label, idx) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={idx === activeTab}
          onClick={() => onChange(idx)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Loader: ({ text }) => <div role="status">{text}</div>,
  Alert: ({ type, title, message, onClose }) => (
    <div role="alert" data-type={type}>
      <strong>{title}:</strong> {message}
      {onClose && (
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
      )}
    </div>
  ),
}));

const listaReportesMock = [
  {
    clave: 'ventas',
    titulo: 'Reporte de Ventas',
    descripcion: 'Ingresos facturados por periodo.',
    usa_fechas: true,
  },
  {
    clave: 'inventario',
    titulo: 'Reporte de Inventario',
    descripcion: 'Estado actual de existencias por almacén.',
    usa_fechas: false,
  },
];

const datosVentasMock = {
  resumen: [
    { etiqueta: 'Total Facturado', valor: 150000, dinero: true },
    { etiqueta: 'Pedidos Completados', valor: 12, dinero: false },
  ],
  columnas: [
    { clave: 'codigo', titulo: 'Código', dinero: false },
    { clave: 'cliente', titulo: 'Cliente', dinero: false },
    { clave: 'total', titulo: 'Total', dinero: true },
  ],
  filas: [
    { codigo: 'PED-001', cliente: 'Agroindustrial del Sur', total: 95000 },
    { codigo: 'PED-002', cliente: 'Topografía Central', total: 55000 },
  ],
  generado: '2026-11-29T20:00:00Z',
};

const datosInventarioMock = {
  resumen: [{ etiqueta: 'Ítems Críticos', valor: 1, dinero: false }],
  columnas: [
    { clave: 'sku', titulo: 'SKU', dinero: false },
    { clave: 'estado', titulo: 'Estado', dinero: false },
  ],
  filas: [{ sku: 'BAT-T40', estado: 'Stock bajo' }],
  generado: '2026-11-29T20:05:00Z',
};

describe('AdminReportes', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => true),
    });
    obtenerReportes.mockReset();
    obtenerReporte.mockReset();
    descargarReporte.mockReset();
  });

  test('muestra loader inicial y luego renderiza resumen y tabla del primer reporte', async () => {
    obtenerReportes.mockResolvedValue(listaReportesMock);
    obtenerReporte.mockResolvedValue(datosVentasMock);

    render(<AdminReportes />);

    expect(screen.getByText('Cargando reportes...')).toBeTruthy();

    // Verifica pestañas generadas sin el prefijo "Reporte de "
    expect(await screen.findByRole('tab', { name: 'Ventas' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Inventario' })).toBeTruthy();

    // Verifica tarjetas de resumen y filas de la tabla
    expect(await screen.findByText('Total Facturado')).toBeTruthy();
    expect(screen.getByText('Pedidos Completados')).toBeTruthy();
    expect(screen.getByText('PED-001')).toBeTruthy();
    expect(screen.getByText('Agroindustrial del Sur')).toBeTruthy();
    expect(screen.getByText('2 registro(s) · generado', { exact: false })).toBeTruthy();
  });

  test('muestra alerta de sin acceso cuando falla obtenerReportes', async () => {
    obtenerReportes.mockRejectedValue(new Error('Permisos insuficientes.'));

    render(<AdminReportes />);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Sin acceso:');
    expect(alerta.textContent).toContain('Permisos insuficientes.');
  });

  test('cambia de pestaña a un reporte sin filtro de fechas y oculta los inputs de fecha', async () => {
    obtenerReportes.mockResolvedValue(listaReportesMock);
    obtenerReporte
      .mockResolvedValueOnce(datosVentasMock)
      .mockResolvedValueOnce(datosInventarioMock);

    render(<AdminReportes />);
    await screen.findByText('PED-001');

    // Cambia a la pestaña Inventario (usa_fechas: false)
    fireEvent.click(screen.getByRole('tab', { name: 'Inventario' }));

    expect(
      await screen.findByText(
        'Este reporte muestra la situación actual; no depende de fechas.'
      )
    ).toBeTruthy();
    expect(await screen.findByText('BAT-T40')).toBeTruthy();
    expect(screen.getByText('Stock bajo')).toBeTruthy();
    expect(obtenerReporte).toHaveBeenLastCalledWith('inventario', {
      desde: undefined,
      hasta: undefined,
    });
  });

  test('muestra alerta de validación cuando la fecha inicial es posterior a la final', async () => {
    obtenerReportes.mockResolvedValue(listaReportesMock);
    obtenerReporte.mockResolvedValue(datosVentasMock);

    render(<AdminReportes />);
    await screen.findByText('PED-001');

    const inputDesde = screen.getByLabelText(/Desde/i);
    const inputHasta = screen.getByLabelText(/Hasta/i);

    fireEvent.change(inputDesde, { target: { value: '2026-11-30' } });
    fireEvent.change(inputHasta, { target: { value: '2026-11-01' } });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'La fecha inicial no puede ser posterior a la final.'
    );
    expect(screen.getByRole('button', { name: /PDF/i }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /Excel \(CSV\)/i }).disabled).toBe(true);
  });

  test('aplica rango rápido y muestra estado vacío cuando no hay filas', async () => {
    obtenerReportes.mockResolvedValue(listaReportesMock);
    obtenerReporte.mockResolvedValue({
      resumen: [{ etiqueta: 'Total Facturado', valor: 0, dinero: true }],
      columnas: datosVentasMock.columnas,
      filas: [],
      generado: '2026-11-29T20:10:00Z',
    });

    render(<AdminReportes />);
    expect(
      await screen.findByText('No hay registros en este periodo.')
    ).toBeTruthy();

    const llamadasAntes = obtenerReporte.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: 'Mes anterior' }));

    await waitFor(() => {
      expect(obtenerReporte.mock.calls.length).toBeGreaterThan(llamadasAntes);
    });
  });

  test('descarga PDF y Excel (CSV) y muestra alerta si falla la descarga', async () => {
    obtenerReportes.mockResolvedValue(listaReportesMock);
    obtenerReporte.mockResolvedValue(datosVentasMock);
    descargarReporte
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('Fallo de red'));

    render(<AdminReportes />);
    await screen.findByText('PED-001');

    // Descarga PDF exitosa
    fireEvent.click(screen.getByRole('button', { name: /PDF/i }));
    await waitFor(() => {
      expect(descargarReporte).toHaveBeenCalledWith(
        'ventas',
        'pdf',
        expect.objectContaining({
          desde: expect.any(String),
          hasta: expect.any(String),
        })
      );
    });

    // Descarga CSV con error muestra alerta
    fireEvent.click(screen.getByRole('button', { name: /Excel \(CSV\)/i }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'No se pudo descargar el reporte. Intenta de nuevo.'
    );
  });
});