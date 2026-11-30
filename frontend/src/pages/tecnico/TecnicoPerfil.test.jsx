import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TecnicoPerfil from './TecnicoPerfil';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar actualizarUsuario
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula MisDirecciones para evitar peticiones adicionales en el test del perfil
vi.mock('../../components/cliente/MisDirecciones', () => ({
  default: () => <div data-testid="mis-direcciones">Direcciones</div>,
}));

// Simula componentes UI compartidos para aislar el renderizado del perfil técnico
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

// Respuesta simulada del perfil del técnico
const perfilTecnicoMock = {
  first_name: 'Carlos',
  last_name: 'Sosa',
  email: 'tecnico@4nexus.hn',
  telefono: '99887766',
  foto_perfil_url: null,
  date_joined: '2026-02-10T00:00:00Z',
  is_active: true,
  perfil_tecnico: {
    especialidad_tecnica: 'Electrónica y Gimbal',
    certificacion_fabricante: 'DJI Enterprise Técnico',
    disponible: true,
  },
};

describe('TecnicoPerfil', () => {
  let actualizarUsuarioMock;
  let onLogoutMock;

  beforeEach(() => {
    // Limpia mocks, almacenamiento local y configura sesión simulada
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-tecnico');
    actualizarUsuarioMock = vi.fn();
    onLogoutMock = vi.fn();
    useSesion.mockReturnValue({ actualizarUsuario: actualizarUsuarioMock });
  });

  test('carga especialidad, certificación y permite copiar especialidad', async () => {
    // Simula carga exitosa del perfil técnico
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => perfilTecnicoMock,
    });

    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<TecnicoPerfil onLogout={onLogoutMock} />);

    // Verifica nombre, especialidad y certificación en pantalla
    expect(await screen.findByText('Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('Electrónica y Gimbal')).toBeTruthy();
    expect(screen.getByText('DJI Enterprise Técnico')).toBeTruthy();

    // Copia la especialidad al portapapeles
    fireEvent.click(screen.getByTitle('Copiar especialidad'));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith('Electrónica y Gimbal');
    });
  });

  test('alterna la disponibilidad del técnico y muestra mensaje de confirmación', async () => {
    // Simula GET inicial del perfil y PATCH en /auth/perfil/tecnico/
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/tecnico/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            disponible: false,
            especialidad_tecnica: 'Electrónica y Gimbal',
            certificacion_fabricante: 'DJI Enterprise Técnico',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilTecnicoMock };
      }
      return { ok: false };
    });

    render(<TecnicoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Cambia el estado a No disponible y comprueba la alerta
    fireEvent.click(screen.getByRole('button', { name: 'Marcar No disponible' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Has marcado tu perfil como No disponible.'
    );
  });

  test('edita datos personales desde el modal y actualiza el perfil', async () => {
    // Simula GET inicial y actualización PATCH en /auth/perfil/
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            ...perfilTecnicoMock,
            first_name: 'Carlos Javier',
            last_name: 'Sosa Reyes',
            telefono: '88776655',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilTecnicoMock };
      }
      return { ok: false };
    });

    render(<TecnicoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Abre el modal de Editar Datos Personales y actualiza los campos
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/i }));
    const dialog = screen.getByRole('dialog', {
      name: 'Editar Datos Personales',
    });

    fireEvent.change(dialog.querySelector('input[name="firstName"]'), {
      target: { value: 'Carlos Javier' },
    });
    fireEvent.change(dialog.querySelector('input[name="lastName"]'), {
      target: { value: 'Sosa Reyes' },
    });
    fireEvent.change(dialog.querySelector('input[name="phone"]'), {
      target: { value: '88776655' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    // Verifica nombre actualizado, alerta y llamada a actualizarUsuario
    expect(await screen.findByText('Carlos Javier Sosa Reyes')).toBeTruthy();
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Datos personales actualizados correctamente.'
    );
    expect(actualizarUsuarioMock).toHaveBeenCalledWith({
      first_name: 'Carlos Javier',
      last_name: 'Sosa Reyes',
      telefono: '88776655',
    });
  });

  test('cambia la foto de perfil y muestra previsualización y confirmación', async () => {
    // Simula GET inicial y respuesta PATCH al subir foto de perfil
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            ...perfilTecnicoMock,
            foto_perfil_url: 'https://cdn.ejemplo.com/tecnico.jpg',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilTecnicoMock };
      }
      return { ok: false };
    });

    if (!URL.createObjectURL) URL.createObjectURL = () => '';
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/tecnico-avatar');

    render(<TecnicoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Simula selección de archivo de imagen
    const fileInput = document.querySelector('input[type="file"]');
    const archivo = new File(['imagen'], 'tecnico.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [archivo] } });

    // Verifica previsualización activa, alerta y actualización de sesión
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Foto de perfil actualizada correctamente.'
    );
    expect(createObjectURLSpy).toHaveBeenCalledWith(archivo);
    expect(screen.getByAltText('Foto de perfil').getAttribute('src')).toBe(
      'blob:http://localhost/tecnico-avatar'
    );
    expect(actualizarUsuarioMock).toHaveBeenCalledWith({
      foto_perfil_url: 'https://cdn.ejemplo.com/tecnico.jpg',
    });
  });

  test('cambia la contraseña cuando cumple con todos los requisitos', async () => {
    // Simula GET inicial y respuesta POST exitosa en cambiar-password
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/cambiar-password/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ detail: 'OK' }) };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilTecnicoMock };
      }
      return { ok: false };
    });

    render(<TecnicoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Abre el modal de Cambiar Contraseña y llena los tres campos
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/i }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputsPassword = dialog.querySelectorAll('input[type="password"]');

    fireEvent.change(inputsPassword[0], { target: { value: 'ClaveVieja1!' } });
    fireEvent.change(inputsPassword[1], { target: { value: 'ClaveNueva1!' } });
    fireEvent.change(inputsPassword[2], { target: { value: 'ClaveNueva1!' } });
    fireEvent.click(dialog.querySelector('button[type="submit"]'));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Tu contraseña se cambió correctamente.'
    );
  });
});