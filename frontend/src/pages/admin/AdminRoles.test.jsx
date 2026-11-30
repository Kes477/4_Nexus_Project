import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import AdminRoles from './AdminRoles';
import { useSesion } from '../../hooks/useSesion';
import { obtenerEtiquetaPermiso } from '../../config/permisos';
import {
  listarRoles,
  consultarRol,
  crearRol,
  editarRol,
  eliminarRol,
  listarPermisosDelegables,
  consultarPermisosRol,
  configurarPermisosRol,
} from '../../api/rolesService';

// Simula el hook de sesión para controlar permisos granulares de roles
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula la utilidad de etiquetas de permisos
vi.mock('../../config/permisos', () => ({
  PERMISOS: {
    CREAR_ROLES: 'CREAR_ROLES',
    EDITAR_ROLES: 'EDITAR_ROLES',
    ELIMINAR_ROLES: 'ELIMINAR_ROLES',
    CONFIGURAR_PERMISOS: 'CONFIGURAR_PERMISOS',
  },
  obtenerEtiquetaPermiso: vi.fn(
    (permiso) => permiso.nombre || permiso.codigo_completo || `Permiso ${permiso.id}`
  ),
}));

// Simula el servicio API de roles y permisos delegables
vi.mock('../../api/rolesService', () => ({
  listarRoles: vi.fn(),
  consultarRol: vi.fn(),
  crearRol: vi.fn(),
  editarRol: vi.fn(),
  eliminarRol: vi.fn(),
  listarPermisosDelegables: vi.fn(),
  consultarPermisosRol: vi.fn(),
  configurarPermisosRol: vi.fn(),
}));

// Simula componentes UI compartidos para aislar la lógica de roles
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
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
}));

const rolesMock = [
  {
    id: 1,
    nombre: 'Administrador',
    protegido: true,
    cantidad_usuarios: 2,
    cantidad_permisos: 15,
  },
  {
    id: 2,
    nombre: 'Piloto Senior',
    protegido: false,
    cantidad_usuarios: 0,
    cantidad_permisos: 2,
  },
  {
    id: 3,
    nombre: 'Supervisor de Flota',
    protegido: false,
    cantidad_usuarios: 4,
    cantidad_permisos: 3,
  },
];

describe('AdminRoles', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    listarRoles.mockReset();
    consultarRol.mockReset();
    crearRol.mockReset();
    editarRol.mockReset();
    eliminarRol.mockReset();
    listarPermisosDelegables.mockReset();
    consultarPermisosRol.mockReset();
    configurarPermisosRol.mockReset();
    obtenerEtiquetaPermiso.mockImplementation(
      (permiso) => permiso.nombre || permiso.codigo_completo || `Permiso ${permiso.id}`
    );

    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => true),
    });
  });

  test('muestra estado de carga y luego renderiza indicadores, tabla y búsqueda', async () => {
    listarRoles.mockResolvedValue(rolesMock);

    render(<AdminRoles />);

    expect(screen.getByText('Cargando roles...')).toBeTruthy();

    expect(await screen.findByText('Administrador')).toBeTruthy();
    expect(screen.getByText('Piloto Senior')).toBeTruthy();
    expect(screen.getByText('Supervisor de Flota')).toBeTruthy();

    // Verifica tarjetas de resumen
    expect(screen.getByText('Total de roles')).toBeTruthy();
    expect(screen.getByText('Roles protegidos')).toBeTruthy();
    expect(screen.getByText('Roles personalizados')).toBeTruthy();

    // Filtra por búsqueda
    fireEvent.change(screen.getByLabelText('Buscar rol'), {
      target: { value: 'Piloto' },
    });
    expect(screen.getByText('Piloto Senior')).toBeTruthy();
    expect(screen.queryByText('Supervisor de Flota')).toBeNull();
  });

  test('muestra alerta de error cuando falla listarRoles', async () => {
    listarRoles.mockRejectedValue({
      response: { data: { detail: 'Acceso denegado a roles.' } },
    });

    render(<AdminRoles />);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toBe('Acceso denegado a roles.');
  });

  test('crea un rol personalizado, muestra mensaje y recarga el listado', async () => {
    listarRoles.mockResolvedValue(rolesMock);
    crearRol.mockResolvedValue({ id: 4, nombre: 'Coordinador Aéreo' });

    render(<AdminRoles />);
    await screen.findByText('Piloto Senior');

    fireEvent.click(screen.getByRole('button', { name: /Crear rol/i }));
    const dialog = screen.getByRole('dialog');

    fireEvent.change(within(dialog).getByLabelText('Nombre del rol'), {
      target: { value: 'Coordinador Aéreo' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => {
      expect(crearRol).toHaveBeenCalledWith('Coordinador Aéreo');
      expect(listarRoles).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Rol creado correctamente.'
    );
  });

  test('edita un rol no protegido y elimina un rol sin usuarios asignados', async () => {
    listarRoles.mockResolvedValue(rolesMock);
    editarRol.mockResolvedValue({});
    eliminarRol.mockResolvedValue({});

    render(<AdminRoles />);
    await screen.findByText('Piloto Senior');

    // Edita Piloto Senior (no protegido)
    const filaPiloto = screen.getByText('Piloto Senior').closest('tr');
    fireEvent.click(within(filaPiloto).getByRole('button', { name: /Editar/i }));

    let dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Nombre del rol'), {
      target: { value: 'Piloto Jefe' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Guardar rol' }));

    await waitFor(() => {
      expect(editarRol).toHaveBeenCalledWith(2, 'Piloto Jefe');
    });
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Rol actualizado correctamente.'
    );

    // Elimina Piloto Senior (protegido: false y cantidad_usuarios: 0)
    fireEvent.click(within(filaPiloto).getByRole('button', { name: /Eliminar/i }));
    dialog = screen.getByRole('dialog');
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar eliminación' })
    );

    await waitFor(() => {
      expect(eliminarRol).toHaveBeenCalledWith(2);
    });
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Rol eliminado correctamente.'
    );
  });

  test('consulta y muestra el detalle de un rol en el modal', async () => {
    listarRoles.mockResolvedValue(rolesMock);
    consultarRol.mockResolvedValue({
      ...rolesMock[1],
      permisos: [
        { id: 10, nombre: 'Ver misiones', codigo_completo: 'misiones.view_mision' },
      ],
    });

    render(<AdminRoles />);
    await screen.findByText('Piloto Senior');

    const filaPiloto = screen.getByText('Piloto Senior').closest('tr');
    fireEvent.click(within(filaPiloto).getByRole('button', { name: /Ver/i }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('Ver misiones')).toBeTruthy();
    expect(within(dialog).getByText('misiones.view_mision')).toBeTruthy();
    expect(consultarRol).toHaveBeenCalledWith(2);
  });

  test('configura permisos delegables conservando permisos protegidos', async () => {
    listarRoles.mockResolvedValue(rolesMock);
    listarPermisosDelegables.mockResolvedValue([
      { id: 10, nombre: 'Ver misiones' },
      { id: 11, nombre: 'Crear reportes' },
    ]);
    consultarPermisosRol.mockResolvedValue({
      permisos: [
        { id: 10, nombre: 'Ver misiones' },
        { id: 99, nombre: 'Acceso núcleo' }, // protegido porque no está en delegables
      ],
    });
    configurarPermisosRol.mockResolvedValue({});

    render(<AdminRoles />);
    await screen.findByText('Piloto Senior');

    const filaPiloto = screen.getByText('Piloto Senior').closest('tr');
    fireEvent.click(within(filaPiloto).getByRole('button', { name: /Permisos/i }));

    const dialog = await screen.findByRole('dialog');
    const checkboxCrearReportes = await within(dialog).findByRole('checkbox', {
      name: /Crear reportes/i,
    });
    fireEvent.click(checkboxCrearReportes);

    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Guardar permisos' })
    );

    await waitFor(() => {
      // Incluye 10 (ya asignado), 11 (marcado) y 99 (protegido conservado)
      expect(configurarPermisosRol).toHaveBeenCalledWith(
        2,
        expect.arrayContaining([10, 11, 99])
      );
    });
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(
      'Permisos actualizados correctamente.'
    );
  });

  test('oculta acciones restringidas cuando el usuario no tiene permisos', async () => {
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => false),
    });
    listarRoles.mockResolvedValue(rolesMock);

    render(<AdminRoles />);
    await screen.findByText('Piloto Senior');

    expect(screen.queryByRole('button', { name: /Crear rol/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Editar/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Permisos/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Eliminar/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: /Ver/i }).length).toBe(3);
  });
});