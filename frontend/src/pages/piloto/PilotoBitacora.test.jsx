import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PilotoBitacora from './PilotoBitacora';

// Simula componentes UI compartidos para aislar el renderizado de la bitácora
vi.mock('../../components/ui', () => ({
  Loader: ({ text }) => <div>{text}</div>,
  Button: ({ children, onClick, disabled }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Badge: ({ text }) => <span>{text}</span>,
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

// Datos de prueba para verificar normalización, filtros y métricas
const misionesMock = [
  {
    id: 1,
    fecha_programada: '2026-05-10T10:00:00Z',
    ubicacion: 'Tegucigalpa',
    cliente: '',
    categoria: 'inspeccion_solar',
    dron_asignado: 'DJI Mavic 3',
    duracion_horas: 1.5,
    area_size: '15 ha',
    estado: 'COMPLETADA',
  },
  {
    id: 2,
    fecha_programada: '2026-05-12T14:00:00Z',
    ubicacion: 'San Pedro Sula',
    cliente: 'AgroNorte',
    categoria: 'mapeo_agricola',
    dron_asignado: 'Phantom 4 RTK',
    duracion_horas: 0.75,
    area_size: null,
    estado: 'PENDIENTE',
  },
];

describe('PilotoBitacora', () => {
  beforeEach(() => {
    // Restaura mocks y limpia localStorage antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
  });

  test('muestra error cuando no existe token de sesión', async () => {
    render(<PilotoBitacora />);

    // Busca el mensaje de sesión faltante dentro de la alerta renderizada
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('No hay sesión activa');
  });

  test('muestra error si la petición de misiones falla', async () => {
    localStorage.setItem('access_token', 'token-valido');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false });

    render(<PilotoBitacora />);

    // Verifica el mensaje de error devuelto por la API simulada
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Error al cargar la bitácora de vuelos.');
  });

  test('carga, normaliza datos y filtra por texto o pestaña de estado', async () => {
    localStorage.setItem('access_token', 'token-valido');
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => misionesMock,
    });

    render(<PilotoBitacora />);

    // Verifica código formateado, cliente por defecto y duración con área
    expect(await screen.findByText('MIS-0001')).toBeTruthy();
    expect(screen.getByText('Uso Personal')).toBeTruthy();
    expect(screen.getByText('Inspeccion Solar')).toBeTruthy();
    expect(screen.getByText('1 h 30 min (15 ha)')).toBeTruthy();

    // Filtra por término de búsqueda y comprueba el resultado coincidente
    const inputBusqueda = screen.getByPlaceholderText(
      /buscar por código, ubicación, cliente o servicio/i
    );
    fireEvent.change(inputBusqueda, { target: { value: 'AgroNorte' } });
    expect(screen.getByText('MIS-0002')).toBeTruthy();
    expect(screen.queryByText('MIS-0001')).toBeNull();

    // Limpia la búsqueda y filtra por la pestaña Completada
    fireEvent.change(inputBusqueda, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Completada/i }));
    expect(screen.getByText('MIS-0001')).toBeTruthy();
    expect(screen.queryByText('MIS-0002')).toBeNull();
  });

  test('solicita nuevo orden al hacer clic en un encabezado de columna', async () => {
    localStorage.setItem('access_token', 'token-valido');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => misionesMock,
    });

    render(<PilotoBitacora />);
    await screen.findByText('MIS-0001');

    // Pulsa la columna Ubicación para activar el orden ascendente
    fireEvent.click(screen.getByText('Ubicación'));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(
        expect.stringContaining('orden=ubicacion_asc'),
        expect.any(Object)
      );
    });
  });

  test('exporta la bitácora a PDF y muestra mensaje de confirmación', async () => {
    localStorage.setItem('access_token', 'token-valido');
    const mockBlob = new Blob(['contenido-pdf'], { type: 'application/pdf' });

    // Simula la respuesta del listado inicial y la descarga del blob PDF
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => misionesMock,
      })
      .mockResolvedValueOnce({
        ok: true,
        blob: vi.fn().mockResolvedValue(mockBlob),
      });

    // Simula URL.createObjectURL y URL.revokeObjectURL si no existen en el entorno
    if (!URL.createObjectURL) {
      URL.createObjectURL = () => '';
    }
    if (!URL.revokeObjectURL) {
      URL.revokeObjectURL = () => {};
    }

    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/pdf-test');
    const revokeObjectURLSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    // Intercepta el clic en el enlace de descarga sin romper el DOM real
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});

    render(<PilotoBitacora />);
    await screen.findByText('MIS-0001');

    // Dispara la exportación a PDF y comprueba alerta y limpieza de URL
    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('PDF generado y descargado correctamente.');
    expect(createObjectURLSpy).toHaveBeenCalledWith(mockBlob);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:http://localhost/pdf-test');
  });
});