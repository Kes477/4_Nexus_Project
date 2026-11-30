import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PilotoPerfil from './PilotoPerfil';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para controlar actualizarUsuario
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula MisDirecciones para evitar peticiones adicionales en el test del perfil
vi.mock('../../components/cliente/MisDirecciones', () => ({
  default: () => <div data-testid="mis-direcciones">Direcciones</div>,
}));

// Simula componentes UI compartidos para aislar el renderizado del perfil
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

// Respuesta simulada del perfil del piloto y facturación para horas acumuladas
const perfilMock = {
  first_name: 'Carlos',
  last_name: 'Sosa',
  email: 'carlos@4nexus.hn',
  telefono: '99887766',
  foto_perfil_url: null,
  date_joined: '2026-01-15T00:00:00Z',
  is_active: true,
  perfil_piloto: {
    numero_licencia_aeronautica: 'LIC-HN-409',
    tipo_certificacion: 'Operador UAS Avanzado',
    horas_vuelo_acumuladas: 10,
    disponible: true,
  },
};

const facturacionHorasMock = [
  { id: 1, estado: 'COMPLETADA', horas: 4.5 },
  { id: 2, estado: 'COMPLETADA', horas: 3.0 },
];

describe('PilotoPerfil', () => {
  let actualizarUsuarioMock;
  let onLogoutMock;

  beforeEach(() => {
    // Limpia mocks, almacenamiento local y configura sesión simulada
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
    actualizarUsuarioMock = vi.fn();
    onLogoutMock = vi.fn();
    useSesion.mockReturnValue({ actualizarUsuario: actualizarUsuarioMock });
  });

  function mockFetchBase() {
    // Responde a perfil y facturación para inicializar el componente
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/') && (!opts || !opts.method || opts.method === 'GET')) {
        return { ok: true, json: async () => perfilMock };
      }
      if (url.includes('/pilotos/misiones/facturacion/')) {
        return { ok: true, json: async () => facturacionHorasMock };
      }
      return { ok: false, json: async () => ({}) };
    });
  }

  test('carga datos del perfil, suma horas reales y permite copiar licencia', async () => {
    mockFetchBase();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<PilotoPerfil onLogout={onLogoutMock} />);

    // Verifica nombre, licencia, certificación y horas calculadas (4.5 + 3.0 = 7.50 hrs)
    expect(await screen.findByText('Carlos Sosa')).toBeTruthy();
    expect(screen.getByText('LIC-HN-409')).toBeTruthy();
    expect(screen.getByText('Operador UAS Avanzado')).toBeTruthy();
    expect(screen.getByText('7.50 hrs')).toBeTruthy();

    // Copia el número de licencia al portapapeles
    fireEvent.click(screen.getByTitle('Copiar licencia'));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith('LIC-HN-409');
    });
  });

  test('alterna la disponibilidad del piloto y muestra mensaje de confirmación', async () => {
    // Simula carga inicial y respuesta PATCH al cambiar disponibilidad
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/piloto/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            disponible: false,
            numero_licencia_aeronautica: 'LIC-HN-409',
            tipo_certificacion: 'Operador UAS Avanzado',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilMock };
      }
      if (url.includes('/pilotos/misiones/facturacion/')) {
        return { ok: true, json: async () => facturacionHorasMock };
      }
      return { ok: false };
    });

    render(<PilotoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Cambia el estado de disponible a no disponible
    fireEvent.click(screen.getByRole('button', { name: 'Marcar No disponible' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Has marcado tu perfil como No disponible.'
    );
  });

  test('edita datos personales desde el modal y actualiza el perfil', async () => {
    // Simula carga inicial y actualización PATCH en /auth/perfil/
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            ...perfilMock,
            first_name: 'Carlos Javier',
            last_name: 'Sosa Reyes',
            telefono: '88990011',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilMock };
      }
      if (url.includes('/pilotos/misiones/facturacion/')) {
        return { ok: true, json: async () => facturacionHorasMock };
      }
      return { ok: false };
    });

    render(<PilotoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Abre el modal de Editar Datos Personales
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/i }));
    const dialog = screen.getByRole('dialog', {
      name: 'Editar Datos Personales',
    });

    // Modifica nombre, apellido y teléfono dentro del modal
    const nombreInput = dialog.querySelector('input[name="firstName"]');
    const apellidoInput = dialog.querySelector('input[name="lastName"]');
    const telefonoInput = dialog.querySelector('input[name="phone"]');

    fireEvent.change(nombreInput, { target: { value: 'Carlos Javier' } });
    fireEvent.change(apellidoInput, { target: { value: 'Sosa Reyes' } });
    fireEvent.change(telefonoInput, { target: { value: '88990011' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Cambios/i }));

    // Verifica que se actualice el nombre visible y la alerta de éxito
    expect(await screen.findByText('Carlos Javier Sosa Reyes')).toBeTruthy();
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Datos personales actualizados correctamente.'
    );
    expect(actualizarUsuarioMock).toHaveBeenCalledWith({
      first_name: 'Carlos Javier',
      last_name: 'Sosa Reyes',
      telefono: '88990011',
    });
  });

  test('cambia la foto de perfil y muestra previsualización y confirmación', async () => {
    // Simula carga inicial y respuesta PATCH con nueva foto de perfil
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({
            ...perfilMock,
            foto_perfil_url: 'https://cdn.ejemplo.com/piloto.jpg',
          }),
        };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilMock };
      }
      if (url.includes('/pilotos/misiones/facturacion/')) {
        return { ok: true, json: async () => facturacionHorasMock };
      }
      return { ok: false };
    });

    if (!URL.createObjectURL) URL.createObjectURL = () => '';
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:http://localhost/avatar-preview');

    render(<PilotoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Selecciona un archivo de imagen en el input oculto
    const fileInput = document.querySelector('input[type="file"]');
    const archivo = new File(['imagen'], 'foto.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [archivo] } });

    // Verifica alerta de éxito, previsualización activa y actualización en sesión
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Foto de perfil actualizada correctamente.'
    );
    expect(createObjectURLSpy).toHaveBeenCalledWith(archivo);
    expect(screen.getByAltText('Foto de perfil').getAttribute('src')).toBe(
      'blob:http://localhost/avatar-preview'
    );
    expect(actualizarUsuarioMock).toHaveBeenCalledWith({
      foto_perfil_url: 'https://cdn.ejemplo.com/piloto.jpg',
    });
  });

  test('cambia la contraseña cuando cumple con todos los requisitos', async () => {
    // Simula carga inicial y respuesta POST exitosa al cambiar contraseña
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (url.includes('/auth/perfil/cambiar-password/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ detail: 'OK' }) };
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => perfilMock };
      }
      if (url.includes('/pilotos/misiones/facturacion/')) {
        return { ok: true, json: async () => facturacionHorasMock };
      }
      return { ok: false };
    });

    render(<PilotoPerfil onLogout={onLogoutMock} />);
    await screen.findByText('Carlos Sosa');

    // Abre el modal de Cambiar Contraseña
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/i }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputsPassword = dialog.querySelectorAll('input[type="password"]');

    // Completa contraseña actual, nueva contraseña válida y confirmación
    fireEvent.change(inputsPassword[0], { target: { value: 'ClaveVieja1!' } });
    fireEvent.change(inputsPassword[1], { target: { value: 'ClaveNueva1!' } });
    fireEvent.change(inputsPassword[2], { target: { value: 'ClaveNueva1!' } });

    // Envía el formulario y comprueba el mensaje de éxito
    const submitBtn = dialog.querySelector('button[type="submit"]');
    fireEvent.click(submitBtn);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Tu contraseña se cambió correctamente.'
    );
  });
});