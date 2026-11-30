import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ClienteHistorial from './ClienteHistorial';

// Simula componentes UI compartidos para aislar el renderizado del historial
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
  Badge: ({ text }) => <span>{text}</span>,
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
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

// Datos simulados del historial de servicios en distintos estados
const historialMock = [
  {
    id: 1,
    codigo: 'SRV-1001',
    fecha: '2026-11-10',
    ubicacion: 'Tegucigalpa',
    piloto: 'Carlos Sosa',
    servicio: 'Topografía Aérea',
    dron: 'DJI Mavic 3E',
    duracion: 2.5,
    area: '45 ha',
    estado: 'COMPLETADO',
  },
  {
    id: 2,
    codigo: 'SRV-1002',
    fecha: '2026-11-15',
    ubicacion: 'San Pedro Sula',
    piloto: 'Ana López',
    servicio: 'Fumigación Agrícola',
    dron: 'DJI Agras T40',
    duracion: 1.0,
    area: '20 ha',
    estado: 'CANCELADO',
  },
];

describe('ClienteHistorial', () => {
  beforeEach(() => {
    // Limpia mocks y prepara token en localStorage antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
  });

  test('muestra mensaje de permiso denegado cuando el backend responde 403', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 403 });

    render(<ClienteHistorial />);

    // Verifica la alerta con el mensaje de permiso denegado
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'No tienes permiso para consultar el historial.'
    );
  });

  test('filtra por pestaña de estado y busca por código, ubicación o servicio', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => historialMock,
    });

    render(<ClienteHistorial />);

    // Espera carga inicial y comprueba métricas formateadas
    expect(await screen.findByText('SRV-1001')).toBeTruthy();
    expect(screen.getByText('SRV-1002')).toBeTruthy();
    expect(screen.getByText('2 h 30 min (45 ha)')).toBeTruthy();

    // Cambia a la pestaña Completados
    fireEvent.click(screen.getByRole('button', { name: /Completados/i }));
    expect(screen.getByText('SRV-1001')).toBeTruthy();
    expect(screen.queryByText('SRV-1002')).toBeNull();

    // Vuelve a Todos y busca por ubicación
    fireEvent.click(screen.getByRole('button', { name: /Todos/i }));
    const buscador = screen.getByPlaceholderText(
      'Buscar por código, ubicación, piloto o servicio...'
    );
    fireEvent.change(buscador, { target: { value: 'San Pedro Sula' } });

    expect(screen.getByText('SRV-1002')).toBeTruthy();
    expect(screen.queryByText('SRV-1001')).toBeNull();
  });

  test('exporta el historial a PDF y muestra alerta de confirmación', async () => {
    const mockBlob = new Blob(['pdf-historial'], { type: 'application/pdf' });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => historialMock,
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: vi.fn().mockResolvedValue(mockBlob),
      });

    if (!URL.createObjectURL) URL.createObjectURL = () => '';
    if (!URL.revokeObjectURL) URL.revokeObjectURL = () => {};

    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/historial-test');
    const revokeObjectURLSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<ClienteHistorial />);
    await screen.findByText('SRV-1001');

    // Pulsa Exportar PDF y comprueba descarga y mensaje de éxito
    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('PDF generado y descargado correctamente.');
    expect(createObjectURLSpy).toHaveBeenCalledWith(mockBlob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith(
      'blob:http://localhost/historial-test'
    );
  });
});