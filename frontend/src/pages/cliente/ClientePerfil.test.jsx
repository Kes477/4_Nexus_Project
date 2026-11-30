import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ClientePerfil from './ClientePerfil';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar usuario y acciones de perfil/contraseña
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula MisDirecciones para evitar peticiones adicionales en el test del perfil
vi.mock('../../components/cliente/MisDirecciones', () => ({
  default: () => <div data-testid="mis-direcciones">Direcciones</div>,
}));

// Simula el formateador de errores compartidos
vi.mock('../../utils/errores', () => ({
  primerError: vi.fn((err) => err?.message || 'Error al guardar.'),
}));

// Simula componentes UI compartidos para aislar el renderizado del perfil de cliente
vi.mock('../../components/ui', () => ({
  Loader: ({ text }) => <div>{text || 'Cargando...'}</div>,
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
  Input: ({
    value,
    onChange,
    onBlur,
    name,
    type = 'text',
    disabled,
    required,
    maxLength,
  }) => (
    <input
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      required={required}
      maxLength={maxLength}
    />
  ),
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
  SectionHeading: ({ title }) => <h2>{title}</h2>,
}));

// Datos simulados del usuario cliente autenticado
const usuarioClienteMock = {
  first_name: 'Carlos',
  last_name: 'Sosa',
  email: 'cliente@4nexus.hn',
  telefono: '99887766',
  fecha_nacimiento: '1998-05-10',
  foto_perfil_url: null,
  rol: 'cliente',
  date_joined: '2026-03-01T00:00:00Z',
  is_active: true,
};

describe('ClientePerfil', () => {
  let actualizarPerfilMock;
  let cambiarPasswordMock;
  let actualizarUsuarioMock;
  let onLogoutMock;

  beforeEach(() => {
    // Limpia mocks, almacenamiento local y configura sesión simulada
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
    actualizarPerfilMock = vi.fn().mockResolvedValue({});
    cambiarPasswordMock = vi.fn().mockResolvedValue({});
    actualizarUsuarioMock = vi.fn();
    onLogoutMock = vi.fn();

    useSesion.mockReturnValue({
      usuario: usuarioClienteMock,
      cargando: false,
      actualizarPerfil: actualizarPerfilMock,
      cambiarPassword: cambiarPasswordMock,
      actualizarUsuario: actualizarUsuarioMock,
    });
  });

  test('renderiza datos de contacto, permite copiar correo y dispara cerrar sesión', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<ClientePerfil onLogout={onLogoutMock} />);

    // Comprueba nombre, correo y teléfono del cliente
    expect(screen.getByText('Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('cliente@4nexus.hn')).toBeTruthy();
    expect(screen.getByText('99887766')).toBeTruthy();

    // Copia el correo electrónico al portapapeles
    fireEvent.click(screen.getByTitle('Copiar correo'));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith('cliente@4nexus.hn');
    });

    // Dispara el callback onLogout al pulsar Cerrar Sesión
    fireEvent.click(screen.getByRole('button', { name: /Cerrar Sesión/i }));
    expect(onLogoutMock).toHaveBeenCalledTimes(1);
  });

  test('edita datos personales desde el modal y muestra alerta de éxito', async () => {
    render(<ClientePerfil onLogout={onLogoutMock} />);

    // Abre el modal de Editar Datos Personales
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/i }));
    const dialog = screen.getByRole('dialog', {
      name: 'Editar Datos Personales',
    });

    // Modifica nombre y teléfono y guarda los cambios
    fireEvent.change(dialog.querySelector('input[name="first_name"]'), {
      target: { value: 'Carlos Javier' },
    });
    fireEvent.change(dialog.querySelector('input[name="telefono"]'), {
      target: { value: '88776655' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    await waitFor(() => {
      expect(actualizarPerfilMock).toHaveBeenCalledWith({
        first_name: 'Carlos Javier',
        last_name: 'Sosa',
        telefono: '88776655',
        fecha_nacimiento: '1998-05-10',
      });
    });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Tus datos se actualizaron correctamente.'
    );
  });

  test('cambia la foto de perfil y actualiza la sesión', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        foto_perfil_url: 'https://cdn.ejemplo.com/cliente.jpg',
      }),
    });

    if (!URL.createObjectURL) URL.createObjectURL = () => '';
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/cliente-avatar');

    render(<ClientePerfil onLogout={onLogoutMock} />);

    // Selecciona un archivo de imagen en el input oculto
    const fileInput = document.querySelector('input[type="file"]');
    const archivo = new File(['imagen'], 'avatar.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [archivo] } });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Foto de perfil actualizada correctamente.'
    );
    expect(createObjectURLSpy).toHaveBeenCalledWith(archivo);
    expect(actualizarUsuarioMock).toHaveBeenCalledWith({
      foto_perfil_url: 'https://cdn.ejemplo.com/cliente.jpg',
    });
  });

  test('cambia la contraseña cuando cumple con todos los requisitos', async () => {
    render(<ClientePerfil onLogout={onLogoutMock} />);

    // Abre el modal de Cambiar Contraseña y llena los campos requeridos
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/i }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputsPassword = dialog.querySelectorAll('input[type="password"]');

    fireEvent.change(inputsPassword[0], { target: { value: 'ClaveVieja1!' } });
    fireEvent.change(inputsPassword[1], { target: { value: 'ClaveNueva1!' } });
    fireEvent.change(inputsPassword[2], { target: { value: 'ClaveNueva1!' } });
    fireEvent.click(dialog.querySelector('button[type="submit"]'));

    await waitFor(() => {
      expect(cambiarPasswordMock).toHaveBeenCalledWith(
        'ClaveVieja1!',
        'ClaveNueva1!'
      );
    });

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Tu contraseña se cambió correctamente.'
    );
  });
});