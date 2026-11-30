import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import AdminUsuarios from './AdminUsuarios';
import { listarUsuarios } from '../../api/usuariosService';
import { useSesion } from '../../hooks/useSesion';
import { obtenerEtiquetaPermiso } from '../../config/permisos';

// Simula el servicio de usuarios
vi.mock('../../api/usuariosService', () => ({
  listarUsuarios: vi.fn(),
}));

// Simula el hook de sesión para controlar usuario actual y permisos
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula utilidades de permisos
vi.mock('../../config/permisos', () => ({
  PERMISOS: {
    ASIGNAR_ROLES: 'ASIGNAR_ROLES',
    GESTIONAR_ESTADOS: 'GESTIONAR_ESTADOS',
    EDITAR_USUARIOS: 'EDITAR_USUARIOS',
    REGISTRAR_USUARIOS: 'REGISTRAR_USUARIOS',
    CONSULTAR_USUARIOS: 'CONSULTAR_USUARIOS',
    CONSULTAR_ROLES: 'CONSULTAR_ROLES',
  },
  obtenerEtiquetaPermiso: vi.fn((codigo) => `Etiqueta: ${codigo}`),
}));

// Simula componentes UI compartidos para aislar la vista y modales de usuarios
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  SearchBar: ({ placeholder, value, onChange }) => (
    <input
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
    />
  ),
  Select: ({ value, onChange, options = [] }) => (
    <select value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  Badge: ({ text, color }) => <span data-color={color}>{text}</span>,
  Modal: ({ isOpen, title, onClose, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>
          Cerrar modal
        </button>
        {children}
      </div>
    ) : null,
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div role="tablist">
      {tabs.map((tabLabel, idx) => (
        <button
          key={idx}
          type="button"
          role="tab"
          aria-selected={idx === activeTab}
          onClick={() => onChange(idx)}
        >
          {tabLabel}
        </button>
      ))}
    </div>
  ),
}));

// Simula modales auxiliares para aislar AdminUsuarios
vi.mock('../../components/admin/FormularioEmpleado', () => ({
  default: ({ onRegistrado }) => (
    <div data-testid="modal-registro-empleado">
      <button type="button" onClick={onRegistrado}>
        Confirmar registro empleado
      </button>
    </div>
  ),
}));

vi.mock('../../components/admin/FormularioEdicionUsuario', () => ({
  default: ({ usuario, onActualizado }) => (
    <div data-testid="modal-edicion-usuario">
      <span>Editando {usuario.email}</span>
      <button type="button" onClick={() => onActualizado(usuario)}>
        Guardar edición usuario
      </button>
    </div>
  ),
}));

vi.mock('../../components/admin/FormularioEstadoUsuario', () => ({
  default: ({ usuario, onActualizado }) => (
    <div data-testid="modal-estado-usuario">
      <span>Estado de {usuario.email}</span>
      <button type="button" onClick={() => onActualizado(usuario)}>
        Guardar estado usuario
      </button>
    </div>
  ),
}));

vi.mock('../../components/admin/AsignacionRolesModal', () => ({
  default: ({ usuario, onActualizado }) => (
    <div data-testid="modal-asignacion-roles">
      <span>Roles de {usuario.email}</span>
      <button type="button" onClick={() => onActualizado(usuario)}>
        Guardar roles usuario
      </button>
    </div>
  ),
}));

vi.mock('../../components/admin/PermisosUsuarioModal', () => ({
  default: ({ usuario }) => (
    <div data-testid="modal-permisos-usuario">Permisos de {usuario.email}</div>
  ),
}));

vi.mock('../../components/admin/PerfilesUsuarioModal', () => ({
  default: ({ usuario }) => (
    <div data-testid="modal-perfiles-usuario">Perfiles de {usuario.email}</div>
  ),
}));

vi.mock('../../components/admin/ActivacionUsuarioModal', () => ({
  default: ({ usuario }) => (
    <div data-testid="modal-activacion-usuario">Activación de {usuario.email}</div>
  ),
}));

const usuariosMock = [
  {
    id: 1,
    nombre_completo: 'Carlos Admin',
    first_name: 'Carlos',
    last_name: 'Admin',
    email: 'admin@4nexus.hn',
    no_identificacion: '0801-1998-00001',
    roles: ['Administrador'],
    perfiles: ['empleado'],
    estado_cuenta: 'A',
  },
  {
    id: 2,
    nombre_completo: 'Laura Cliente',
    first_name: 'Laura',
    last_name: 'Cliente',
    email: 'laura@cliente.hn',
    no_identificacion: '0801-1999-00002',
    roles: ['Cliente'],
    perfiles: [],
    estado_cuenta: 'I',
  },
  {
    id: 3,
    nombre_completo: 'Mateo Piloto',
    first_name: 'Mateo',
    last_name: 'Piloto',
    email: 'mateo@piloto.hn',
    no_identificacion: '0801-1995-00003',
    roles: ['Piloto'],
    perfiles: ['empleado'],
    estado_cuenta: 'S',
  },
];

const solicitudesMock = [
  {
    id: 77,
    fecha_solicitud: '2026-11-28T12:00:00Z',
    usuario_nombre: 'Sofía Solicitante',
    usuario_email: 'sofia@cliente.hn',
    numero_licencia_aeronautica: 'LIC-HN-900',
    tipo_certificacion: 'Operador RPAS',
  },
];

describe('AdminUsuarios', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');

    listarUsuarios.mockReset();
    useSesion.mockReturnValue({
      usuario: { id: 1, is_superuser: true },
      tienePermiso: vi.fn(() => true),
    });
  });

  function mockFetchEndpoints({
    solicitudes = solicitudesMock,
    aprobarOk = true,
    permisosEfectivos = ['misiones.view_mision', 'misiones.add_mision'],
  } = {}) {
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      const method = opts.method || 'GET';

      if (urlStr.includes('/gestion/solicitudes-piloto/') && method === 'GET') {
        return { ok: true, json: async () => solicitudes };
      }
      if (/\/gestion\/solicitudes-piloto\/\d+\/aprobar\//.test(urlStr) && method === 'PATCH') {
        return aprobarOk
          ? { ok: true, json: async () => ({}) }
          : { ok: false, json: async () => ({ detail: 'No se pudo aprobar.' }) };
      }
      if (/\/gestion\/usuarios\/\d+\/permisos\//.test(urlStr) && method === 'GET') {
        return {
          ok: true,
          json: async () => ({ permisos_efectivos: permisosEfectivos }),
        };
      }
      return { ok: false, json: async () => ({}) };
    });
  }

  test('muestra mensaje cuando el usuario no tiene permiso CONSULTAR_USUARIOS', () => {
    useSesion.mockReturnValue({
      usuario: { id: 5, is_superuser: false },
      tienePermiso: vi.fn(() => false),
    });

    render(<AdminUsuarios />);

    expect(
      screen.getByText('No tienes permiso para consultar usuarios.')
    ).toBeTruthy();
    expect(listarUsuarios).not.toHaveBeenCalled();
  });

  test('muestra estado de carga y luego renderiza indicadores, pestañas y tabla de usuarios', async () => {
    listarUsuarios.mockResolvedValue(usuariosMock);
    mockFetchEndpoints();

    render(<AdminUsuarios />);

    expect(screen.getByText('Cargando usuarios...')).toBeTruthy();

    expect(await screen.findByText('Carlos Admin')).toBeTruthy();
    expect(screen.getByText('Laura Cliente')).toBeTruthy();
    expect(screen.getByText('Mateo Piloto')).toBeTruthy();

    // Verifica tarjetas indicadoras (1 activa, 1 inactiva, 1 suspendida de 3 totales)
    expect(screen.getByText('Usuarios registrados')).toBeTruthy();
    expect(screen.getByText('Cuentas activas')).toBeTruthy();
    expect(screen.getByText('Cuentas inactivas')).toBeTruthy();
    expect(screen.getByText('Suspendidas o bloqueadas')).toBeTruthy();
    expect(screen.getAllByText('1').length).toBeGreaterThanOrEqual(3);
  });

  test('filtra usuarios por pestaña de Clientes y por buscador de texto', async () => {
    listarUsuarios.mockResolvedValue(usuariosMock);
    mockFetchEndpoints();

    render(<AdminUsuarios />);
    await screen.findByText('Laura Cliente');

    // Pestaña Clientes (índice 1) muestra solo a Laura Cliente
    fireEvent.click(screen.getByRole('tab', { name: /Clientes/i }));
    expect(screen.getByText('Laura Cliente')).toBeTruthy();
    expect(screen.queryByText('Carlos Admin')).toBeNull();
    expect(screen.queryByText('Mateo Piloto')).toBeNull();

    // Vuelve a Todos y busca por correo
    fireEvent.click(screen.getByRole('tab', { name: /Todos/i }));
    fireEvent.change(
      screen.getByPlaceholderText('Nombre, correo o identificación...'),
      { target: { value: 'mateo@piloto.hn' } }
    );
    expect(screen.getByText('Mateo Piloto')).toBeTruthy();
    expect(screen.queryByText('Laura Cliente')).toBeNull();
  });

  test('abre información de usuario, consulta permisos efectivos y abre acordeón', async () => {
    listarUsuarios.mockResolvedValue(usuariosMock);
    const fetchSpy = mockFetchEndpoints();

    render(<AdminUsuarios />);
    await screen.findByText('Laura Cliente');

    const filaLaura = screen.getByText('Laura Cliente').closest('tr');
    fireEvent.click(within(filaLaura).getByRole('button', { name: /Ver/i }));

    const dialogInfo = screen.getByRole('dialog');
    expect(within(dialogInfo).getByText('laura@cliente.hn')).toBeTruthy();

    // Abre el modal de permisos efectivos de Laura
    fireEvent.click(within(dialogInfo).getByRole('button', { name: /Ver permisos/i }));

    const dialogPermisos = await screen.findByRole('dialog', {
      name: 'Permisos efectivos',
    });
    expect(await within(dialogPermisos).findByText('misiones')).toBeTruthy();

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/gestion/usuarios/2/permisos/'),
        expect.any(Object)
      );
    });

    // Expande el acordeón del módulo misiones
    fireEvent.click(within(dialogPermisos).getByRole('button', { name: /misiones/i }));
    expect(
      within(dialogPermisos).getByText('Etiqueta: misiones.view_mision')
    ).toBeTruthy();
    expect(
      within(dialogPermisos).getByText('Etiqueta: misiones.add_mision')
    ).toBeTruthy();
  });

  test('navega a Solicitudes de piloto y aprueba una solicitud', async () => {
    listarUsuarios.mockResolvedValue(usuariosMock);
    const fetchSpy = mockFetchEndpoints();

    render(<AdminUsuarios />);
    await screen.findByText('Carlos Admin');

    // Cambia a la pestaña Solicitudes (índice 5)
    const tabs = screen.getAllByRole('tab');
    fireEvent.click(tabs[5]);

    expect(await screen.findByText('Sofía Solicitante')).toBeTruthy();
    expect(screen.getByText('LIC-HN-900')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Aprobar Piloto/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/gestion/solicitudes-piloto/77/aprobar/'),
        expect.objectContaining({ method: 'PATCH' })
      );
      expect(listarUsuarios).toHaveBeenCalledTimes(2);
    });

    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      '¡Usuario convertido a Piloto exitosamente!'
    );
  });

  test('abre el modal de registro de empleado y actualiza vista al registrar', async () => {
    listarUsuarios.mockResolvedValue(usuariosMock);
    mockFetchEndpoints();

    render(<AdminUsuarios />);
    await screen.findByText('Carlos Admin');

    fireEvent.click(
      screen.getByRole('button', { name: /\+ Registrar empleado/i })
    );
    expect(screen.getByTestId('modal-registro-empleado')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Confirmar registro empleado' })
    );

    await waitFor(() => {
      expect(listarUsuarios).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Empleado registrado correctamente.'
    );
  });
});