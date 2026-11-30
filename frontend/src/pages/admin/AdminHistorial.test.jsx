import { describe, test, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminHistorial from './AdminHistorial';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para evitar que useSesion() devuelva null en CI
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula permisos de auditoría para el componente
vi.mock('../../config/permisos', () => ({
  PERMISOS: {
    EXPORTAR_HISTORIAL: 'EXPORTAR_HISTORIAL',
  },
}));

// Simula componentes UI compartidos para aislar la lógica de auditoría y filtros
vi.mock('../../components/ui', () => ({
  SectionHeading: ({ title, description }) => (
    <div>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  ),
  Button: ({ children, onClick, disabled, ...rest }) => (
    <button type="button" onClick={onClick} disabled={disabled} {...rest}>
      {children}
    </button>
  ),
  Badge: ({ text, color }) => <span data-color={color}>{text}</span>,
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h3>{title}</h3>
        {children}
      </div>
    ) : null,
  Loader: ({ text }) => <div role="status">{text}</div>,
  Alert: ({ type, title, message, onClose }) => (
    <div role="alert" data-type={type}>
      <strong>{title}:</strong> {message}
      {onClose && (
        <button type="button" onClick={onClose}>
          x
        </button>
      )}
    </div>
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div>
      {tabs.map((label, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === activeTab}
          onClick={() => onChange(i)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
}));

// Datos simulados de la bitácora con distintos estados, módulos y responsables
const logsMock = [
  {
    id: 'LOG-1',
    date: '2026-11-10',
    targetModule: 'Usuarios',
    responsible: 'Ana Ruiz',
    action: 'Crear usuario',
    actionDetails: 'Detalle A',
    status: 'COMPLETADO',
    securityLevel: 'Baja',
    tipo: 'USER_CREATE',
    affectedCount: 1,
  },
  {
    id: 'LOG-2',
    date: '2026-11-11',
    targetModule: 'Misiones',
    responsible: 'Luis Paz',
    action: 'Cancelar misión',
    actionDetails: 'Detalle B',
    status: 'CANCELADO',
    securityLevel: 'Alta',
    tipo: 'MISSION_CANCEL',
    affectedCount: 2,
  },
  {
    id: 'LOG-3',
    date: '2026-11-12',
    targetModule: 'Pagos',
    responsible: 'María Gil',
    action: 'Revisar pago',
    actionDetails: 'Detalle C',
    status: 'PENDIENTE',
    securityLevel: 'Media',
    tipo: 'PAYMENT_REVIEW',
    affectedCount: 3,
  },
];

describe('AdminHistorial', () => {
  let originalCreateObjectURL;
  let originalRevokeObjectURL;

  beforeAll(() => {
    originalCreateObjectURL = globalThis.URL.createObjectURL;
    originalRevokeObjectURL = globalThis.URL.revokeObjectURL;
  });

  afterAll(() => {
    // Restaura las funciones originales de URL tras finalizar la suite
    if (originalCreateObjectURL === undefined) delete globalThis.URL.createObjectURL;
    else globalThis.URL.createObjectURL = originalCreateObjectURL;
    if (originalRevokeObjectURL === undefined) delete globalThis.URL.revokeObjectURL;
    else globalThis.URL.revokeObjectURL = originalRevokeObjectURL;
  });

  beforeEach(() => {
    // Limpia mocks, token y prepara mocks de sesión y descarga antes de cada prueba
    vi.restoreAllMocks();
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => true),
    });
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  const renderHistorial = () => render(<AdminHistorial />);

  const mockFetchOk = (logs = logsMock) => {
    // Simula respuesta exitosa del endpoint de auditoría
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/auditoria/')) {
        return { ok: true, json: async () => logs };
      }
      return { ok: false };
    });
  };

  test('muestra el loader mientras carga la bitácora', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}));
    renderHistorial();

    expect(screen.getByText('Cargando bitácora de auditoría...')).toBeTruthy();
  });

  test('renderiza la tabla con los registros cargados', async () => {
    mockFetchOk();
    renderHistorial();

    expect(await screen.findByText('Panel de Auditoría')).toBeTruthy();
    expect(screen.getByText(/Registro de eventos administrativos/i)).toBeTruthy();

    expect(screen.getByText('LOG-1')).toBeTruthy();
    expect(screen.getByText('LOG-2')).toBeTruthy();
    expect(screen.getByText('LOG-3')).toBeTruthy();

    expect(screen.getByText('Usuarios')).toBeTruthy();
    expect(screen.getByText('Misiones')).toBeTruthy();
    expect(screen.getByText('Pagos')).toBeTruthy();
    expect(screen.getByText('Ana Ruiz')).toBeTruthy();
    expect(screen.getByText('Luis Paz')).toBeTruthy();
    expect(screen.getByText('María Gil')).toBeTruthy();
  });

  test('muestra mensaje de error cuando el endpoint devuelve 403', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 403 });
    renderHistorial();

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/No tienes permisos de administrador/i);
  });

  test('muestra mensaje de error genérico cuando el fetch falla con otro status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 500 });
    renderHistorial();

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/Error al cargar la bitácora de auditoría/i);
  });

  test('muestra estado vacío cuando no hay registros en la bitácora', async () => {
    mockFetchOk([]);
    renderHistorial();

    expect(await screen.findByText('No se encontraron registros')).toBeTruthy();
    expect(screen.getByText(/Aún no hay eventos registrados/i)).toBeTruthy();
  });

  test('filtra los registros mediante el buscador', async () => {
    mockFetchOk();
    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText(/Buscar por ID/i), {
      target: { value: 'Ana Ruiz' },
    });

    expect(screen.getByText('LOG-1')).toBeTruthy();
    expect(screen.queryByText('LOG-2')).toBeNull();
    expect(screen.queryByText('LOG-3')).toBeNull();
  });

  test('muestra estado vacío con opción de limpiar búsqueda al no haber coincidencias', async () => {
    mockFetchOk();
    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText(/Buscar por ID/i), {
      target: { value: 'zzzz-inexistente' },
    });

    expect(screen.getByText('No se encontraron registros')).toBeTruthy();
    expect(screen.getByText(/Ajusta la búsqueda o los filtros/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Limpiar búsqueda/i }));
    expect(screen.getByText('LOG-1')).toBeTruthy();
  });

  test('filtra por estado usando las pestañas (Tabs)', async () => {
    mockFetchOk();
    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    const tabCompletados = screen.getByRole('button', { name: /Completados/i });
    fireEvent.click(tabCompletados);
    expect(tabCompletados.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('LOG-1')).toBeTruthy();
    expect(screen.queryByText('LOG-2')).toBeNull();
    expect(screen.queryByText('LOG-3')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Cancelados\/Rechazados/i }));
    expect(screen.getByText('LOG-2')).toBeTruthy();
    expect(screen.queryByText('LOG-1')).toBeNull();
    expect(screen.queryByText('LOG-3')).toBeNull();
  });

  test('abre el modal de detalle al hacer clic en una fila', async () => {
    mockFetchOk();
    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    // Dispara clic sobre la fila correspondiente a LOG-1
    fireEvent.click(screen.getByText('LOG-1').closest('tr'));

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Detalle de Bitácora: LOG-1')).toBeTruthy();
    expect(screen.getByText('Crear usuario')).toBeTruthy();
    expect(screen.getByText('Seguridad: Baja')).toBeTruthy();
    expect(screen.getByText(/User Create/i)).toBeTruthy();
  });

  test('cierra el modal de detalle con el botón "Cerrar"', async () => {
    mockFetchOk();
    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.click(screen.getByText('LOG-1').closest('tr'));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('deshabilita los botones de exportación cuando no hay registros filtrados', async () => {
    mockFetchOk([]);
    renderHistorial();
    expect(await screen.findByText('No se encontraron registros')).toBeTruthy();

    expect(screen.getByRole('button', { name: /Exportar CSV/i }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /Exportar PDF/i }).disabled).toBe(true);
  });

  test('exporta CSV y muestra mensaje de éxito', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/auditoria/exportar-csv/')) {
        return {
          ok: true,
          blob: async () => new Blob(['csv-data'], { type: 'text/csv' }),
        };
      }
      if (url.includes('/gestion/auditoria/')) {
        return { ok: true, json: async () => logsMock };
      }
      return { ok: false };
    });

    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Exportar CSV/i }));

    await waitFor(() => {
      expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
      expect(globalThis.URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/Reporte CSV generado correctamente/i);
  });

  test('exporta PDF y muestra mensaje de éxito', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/gestion/auditoria/exportar-pdf/')) {
        return {
          ok: true,
          blob: async () => new Blob(['pdf-data'], { type: 'application/pdf' }),
        };
      }
      if (url.includes('/gestion/auditoria/')) {
        return { ok: true, json: async () => logsMock };
      }
      return { ok: false };
    });

    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/i }));

    await waitFor(() => {
      expect(globalThis.URL.createObjectURL).toHaveBeenCalledTimes(1);
      expect(HTMLAnchorElement.prototype.click).toHaveBeenCalledTimes(1);
    });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/Reporte PDF generado correctamente/i);
  });

  test('muestra error cuando falla la exportación', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (url.includes('/exportar-csv/')) return { ok: false };
      if (url.includes('/gestion/auditoria/')) {
        return { ok: true, json: async () => logsMock };
      }
      return { ok: false };
    });

    renderHistorial();
    expect(await screen.findByText('LOG-1')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Exportar CSV/i }));
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/No se pudo exportar el reporte/i);
  });
});