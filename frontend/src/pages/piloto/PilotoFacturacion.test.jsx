import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PilotoFacturacion from './PilotoFacturacion';

// Simula componentes UI compartidos para aislar el renderizado de facturación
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
  Select: ({ options, value, onChange }) => (
    <select aria-label="Periodo" value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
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
  Badge: ({ text }) => <span>{text}</span>,
  Button: ({ children, onClick, disabled }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

// Usa una fecha local fija para que el filtro mensual sea determinista
const fechaActualMock = new Date(2026, 10, 29, 12, 0, 0);

// Incluye registros de vuelo válidos, servicios técnicos excluidos y otro mes
const registrosFacturacionMock = [
  {
    id: 1,
    fecha: '2026-11-25',
    cliente: 'AgroSur',
    categoria: 'topografia_aerea',
    horas: 3.5,
    monto: 6500,
    estado: 'COMPLETADA',
  },
  {
    id: 2,
    fecha: '2026-11-20',
    cliente: 'Inspección Taller',
    categoria: 'mantenimiento_drone',
    horas: 2.0,
    monto: 1800,
    estado: 'COMPLETADA',
  },
  {
    id: 3,
    fecha: '2026-09-10',
    cliente: 'Cliente Antiguo',
    categoria: 'fotografia',
    horas: 1.5,
    monto: 3000,
    estado: 'COMPLETADA',
  },
];

describe('PilotoFacturacion', () => {
  beforeEach(() => {
    // Fija la fecha del sistema y limpia almacenamiento y mocks
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(fechaActualMock);
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
  });

  afterEach(() => {
    // Restaura reloj real al terminar cada prueba
    vi.useRealTimers();
  });

  test('muestra mensaje de permiso denegado cuando el backend responde 403', async () => {
    // Simula respuesta 403 al consultar facturación
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 403 });

    render(<PilotoFacturacion />);

    // Verifica el mensaje específico para estado 403
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'No tienes permiso para consultar la facturación.'
    );
  });

  test('filtra servicios técnicos, calcula totales y filtra por periodo y pestaña', async () => {
    // Simula listado de registros con un servicio técnico excluido
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => registrosFacturacionMock,
    });

    render(<PilotoFacturacion />);

    // Verifica que solo se cuenten los 2 servicios de vuelo (6500 + 3000 = 9500 y 5.0 h)
    expect(await screen.findByText('AgroSur')).toBeTruthy();
    expect(screen.queryByText('Inspección Taller')).toBeNull();
    expect(screen.getByText('5.0 h')).toBeTruthy();

    // En el periodo mensual actual solo aparece AgroSur (6500)
    expect(screen.getAllByText(/6,500/).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Cliente Antiguo')).toBeNull();

    // Cambia a periodo Anual para incluir también el registro de septiembre
    fireEvent.change(screen.getByLabelText('Periodo'), {
      target: { value: 'anual' },
    });
    expect(await screen.findByText('Cliente Antiguo')).toBeTruthy();

    // Filtra por la pestaña de Topografia Aerea
    fireEvent.click(screen.getByRole('button', { name: /Topografia Aerea/i }));
    expect(screen.getByText('AgroSur')).toBeTruthy();
    expect(screen.queryByText('Cliente Antiguo')).toBeNull();
  });

  test('exporta la facturación a PDF y muestra confirmación', async () => {
    const mockBlob = new Blob(['pdf-facturacion'], { type: 'application/pdf' });

    // Simula carga inicial y respuesta de descarga del PDF
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => registrosFacturacionMock,
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: vi.fn().mockResolvedValue(mockBlob),
      });

    // Asegura existencia de métodos URL en el entorno de pruebas
    if (!URL.createObjectURL) URL.createObjectURL = () => '';
    if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};

    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/facturacion-test');
    const revokeObjectURLSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<PilotoFacturacion />);
    await screen.findByText('AgroSur');

    // Pulsa Exportar PDF y verifica descarga y alerta de éxito
    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('PDF generado y descargado correctamente.');
    expect(createObjectURLSpy).toHaveBeenCalledWith(mockBlob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith(
      'blob:http://localhost/facturacion-test'
    );
  });
});