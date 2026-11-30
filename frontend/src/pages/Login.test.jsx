import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Login from './Login';
import { useSesion } from '../hooks/useSesion';
import { obtenerDestinoInicial } from '../config/paneles';
import { useTheme } from '../context/useTheme';

const mockNavigate = vi.fn();
const mockToggleTheme = vi.fn();
let mockLocationState = null;

// Simula useNavigate y useLocation para probar redirecciones de login y registro
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ state: mockLocationState }),
  };
});

// Simula el hook de sesión para controlar inicio de sesión y registro
vi.mock('../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula el resolvedor de panel inicial según usuario/rol
vi.mock('../config/paneles', () => ({
  obtenerDestinoInicial: vi.fn(),
}));

// Simula el hook de tema claro/oscuro
vi.mock('../context/useTheme', () => ({
  useTheme: vi.fn(),
}));

// Simula componentes UI compartidos para aislar la lógica de autenticación
vi.mock('../components/ui', () => ({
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
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  IconButton: ({ title, onClick }) => (
    <button type="button" title={title} onClick={onClick}>
      {title || 'Icono'}
    </button>
  ),
  Input: ({
    name,
    value,
    onChange,
    onBlur,
    type = 'text',
    placeholder,
    maxLength,
    error,
  }) => (
    <div>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        placeholder={placeholder}
        maxLength={maxLength}
      />
      {error && <span>{error}</span>}
    </div>
  ),
  Checkbox: ({ checked, onChange, label }) => (
    <label>
      <input type="checkbox" checked={checked} onChange={onChange} />
      {label}
    </label>
  ),
  Modal: ({ isOpen, title, onClose, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>
          Cerrar
        </button>
        {children}
      </div>
    ) : null,
}));

function renderLogin() {
  // Envuelve Login en MemoryRouter para soportar enlaces
  return render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>
  );
}

describe('Login', () => {
  let iniciarSesionMock;
  let registrarseMock;

  beforeEach(() => {
    // Limpia mocks, almacenamiento local y configura estado inicial
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockToggleTheme.mockReset();
    mockLocationState = null;
    localStorage.clear();

    iniciarSesionMock = vi.fn();
    registrarseMock = vi.fn();

    useSesion.mockReturnValue({
      iniciarSesion: iniciarSesionMock,
      registrarse: registrarseMock,
    });
    obtenerDestinoInicial.mockReturnValue('/cliente');
    useTheme.mockReturnValue({ theme: 'light', toggleTheme: mockToggleTheme });
  });

  test('inicia sesión correctamente, guarda user_email y navega al panel', async () => {
    iniciarSesionMock.mockResolvedValue({
      email: 'carlos@4nexus.hn',
      rol: 'cliente',
    });

    renderLogin();

    fireEvent.change(document.querySelector('input[name="email"]'), {
      target: { value: 'carlos@4nexus.hn' },
    });
    fireEvent.change(document.querySelector('input[name="password"]'), {
      target: { value: 'ClaveSegura1!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Ingresar al sistema' })
    );

    await waitFor(() => {
      expect(iniciarSesionMock).toHaveBeenCalledWith(
        'carlos@4nexus.hn',
        'ClaveSegura1!'
      );
      expect(localStorage.getItem('user_email')).toBe('carlos@4nexus.hn');
      expect(mockNavigate).toHaveBeenCalledWith('/cliente', {
        replace: true,
        state: undefined,
      });
    });
  });

  test('muestra error de credenciales incorrectas cuando el backend responde 401', async () => {
    iniciarSesionMock.mockRejectedValue({
      response: { status: 401, data: {} },
    });

    renderLogin();

    fireEvent.change(document.querySelector('input[name="email"]'), {
      target: { value: 'carlos@4nexus.hn' },
    });
    fireEvent.change(document.querySelector('input[name="password"]'), {
      target: { value: 'ClaveIncorrecta1!' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Ingresar al sistema' })
    );

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Correo o contraseña incorrectos.');
  });

  test('completa los 3 pasos de registro y finaliza la creación de cuenta', async () => {
    registrarseMock.mockResolvedValue({
      email: 'nuevo@4nexus.hn',
      rol: 'cliente',
    });

    renderLogin();

    // Cambia a pestaña Registrar (Paso 1)
    fireEvent.click(screen.getByRole('button', { name: 'Registrar' }));
    fireEvent.change(document.querySelector('input[name="email"]'), {
      target: { value: 'nuevo@4nexus.hn' },
    });
    const inputsPassword = document.querySelectorAll('input[type="password"]');
    fireEvent.change(inputsPassword[0], {
      target: { value: 'ClaveSegura1!' },
    });
    fireEvent.change(inputsPassword[1], {
      target: { value: 'ClaveSegura1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    // Paso 2: información personal
    expect(screen.getByText('Información personal')).toBeTruthy();
    fireEvent.change(document.querySelector('input[name="nombres"]'), {
      target: { value: 'Carlos Javier' },
    });
    fireEvent.change(document.querySelector('input[name="apellidos"]'), {
      target: { value: 'Sosa Reyes' },
    });
    fireEvent.change(document.querySelector('input[name="telefono"]'), {
      target: { value: '99887766' },
    });
    fireEvent.change(document.querySelector('input[name="identificacion"]'), {
      target: { value: '0801199812345' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    // Paso 3: acepta términos y finaliza registro
    expect(screen.getByText('Verificación Final')).toBeTruthy();
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[checkboxes.length - 1]);
    fireEvent.click(
      screen.getByRole('button', { name: 'Finalizar Registro' })
    );

    await waitFor(() => {
      expect(registrarseMock).toHaveBeenCalledWith({
        email: 'nuevo@4nexus.hn',
        password: 'ClaveSegura1!',
        first_name: 'Carlos Javier',
        last_name: 'Sosa Reyes',
        no_identificacion: '0801199812345',
        telefono: '99887766',
      });
      expect(mockNavigate).toHaveBeenCalledWith('/cliente', {
        replace: true,
        state: undefined,
      });
    });
  });

  test('solicita código de recuperación y restablece la contraseña en 2 pasos', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'Código enviado a tu correo.' }),
      })
      .mockResolvedValueOnce({
        ok: true,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'Contraseña restablecida' }),
      });

    renderLogin();

    // Abre flujo de recuperación
    fireEvent.click(
      screen.getByRole('button', { name: '¿Olvidaste tu contraseña?' })
    );
    fireEvent.change(screen.getByPlaceholderText('tu@correo.com'), {
      target: { value: 'carlos@4nexus.hn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Enviar código/i }));

    // Paso 2 de recuperación: código de 6 dígitos y nueva contraseña
    const codigoInput = await screen.findByPlaceholderText('123456');
    fireEvent.change(codigoInput, { target: { value: '654321' } });
    const passInputs = document.querySelectorAll('input[type="password"]');
    fireEvent.change(passInputs[0], { target: { value: 'NuevaClave1!' } });
    fireEvent.change(passInputs[1], { target: { value: 'NuevaClave1!' } });
    fireEvent.click(
      screen.getByRole('button', { name: 'Cambiar Contraseña' })
    );

    expect(await screen.findByText('¡Contraseña Restablecida!')).toBeTruthy();
  });
});