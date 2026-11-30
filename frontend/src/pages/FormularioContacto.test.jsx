import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import emailjs from '@emailjs/browser';
import FormularioContacto from './FormularioContacto';
import { useTheme } from '../context/useTheme';

const mockNavigate = vi.fn();
const mockToggleTheme = vi.fn();

// Simula useNavigate para verificar navegación al cancelar o volver al inicio
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Simula el hook de tema claro/oscuro
vi.mock('../context/useTheme', () => ({
  useTheme: vi.fn(),
}));

// Simula emailjs para controlar el envío del formulario de contacto
vi.mock('@emailjs/browser', () => ({
  default: {
    send: vi.fn(),
  },
}));

// Simula componentes UI compartidos para aislar la lógica del formulario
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
  Input: ({ name, value, onChange, onBlur, type = 'text', disabled, error }) => (
    <div>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
      />
      {error && <span>{error}</span>}
    </div>
  ),
  Checkbox: ({ name, checked, onChange, onBlur, label }) => (
    <label>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={onChange}
        onBlur={onBlur}
      />
      {label}
    </label>
  ),
}));

function renderFormulario() {
  // Envuelve FormularioContacto en MemoryRouter para soportar enlaces
  return render(
    <MemoryRouter>
      <FormularioContacto />
    </MemoryRouter>
  );
}

describe('FormularioContacto', () => {
  beforeEach(() => {
    // Limpia mocks y configura tema claro por defecto
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockToggleTheme.mockReset();
    if (!window.scrollTo) window.scrollTo = () => {};
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    useTheme.mockReturnValue({ theme: 'light', toggleTheme: mockToggleTheme });
  });

  test('valida campos del paso 1 y alterna el tema claro/oscuro', () => {
    renderFormulario();

    // Alterna el tema desde el botón de cabecera
    fireEvent.click(screen.getByTitle('Cambiar a modo oscuro'));
    expect(mockToggleTheme).toHaveBeenCalledTimes(1);

    // Intenta avanzar al paso 2 sin completar los campos obligatorios
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getAllByText('Este campo es obligatorio.').length).toBeGreaterThanOrEqual(3);
  });

  test('avanza al paso 2, envía el mensaje con emailjs y permite reiniciar', async () => {
    emailjs.send.mockResolvedValue({ status: 200, text: 'OK' });

    renderFormulario();

    // Completa el paso 1
    fireEvent.change(document.querySelector('input[name="nombre"]'), {
      target: { value: 'Carlos Sosa' },
    });
    fireEvent.change(document.querySelector('input[name="email"]'), {
      target: { value: 'carlos@4nexus.hn' },
    });
    fireEvent.change(document.querySelector('input[name="telefono"]'), {
      target: { value: '95952026' },
    });
    fireEvent.change(document.querySelector('select[name="tipoConsulta"]'), {
      target: { value: 'reparacion' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    // Completa el paso 2 y envía
    expect(screen.getByText('Paso 2: Detalles del mensaje')).toBeTruthy();
    fireEvent.change(document.querySelector('input[name="asunto"]'), {
      target: { value: 'Revisión de gimbal' },
    });
    fireEvent.change(document.querySelector('textarea[name="mensaje"]'), {
      target: { value: 'Necesito revisar el estabilizador de mi dron.' },
    });
    fireEvent.click(
      screen.getByLabelText('Acepto ser contactado por 4 Nexus.')
    );
    fireEvent.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    await waitFor(() => {
      expect(emailjs.send).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(String),
        expect.objectContaining({
          nombre: 'Carlos Sosa',
          email: 'carlos@4nexus.hn',
          telefono: '95952026',
          tipoConsulta: 'reparacion',
          asunto: 'Revisión de gimbal',
          mensaje: 'Necesito revisar el estabilizador de mi dron.',
        }),
        expect.any(String)
      );
    });

    expect(await screen.findByText('¡Mensaje enviado!')).toBeTruthy();

    // Reinicia el formulario para enviar otro mensaje
    fireEvent.click(screen.getByRole('button', { name: 'Enviar otro' }));
    expect(screen.getByText('Paso 1: Información de contacto')).toBeTruthy();
  });

  test('muestra alerta de error si falla emailjs', async () => {
    emailjs.send.mockRejectedValue(new Error('Error de red'));

    renderFormulario();

    // Completa el paso 1
    fireEvent.change(document.querySelector('input[name="nombre"]'), {
      target: { value: 'Ana López' },
    });
    fireEvent.change(document.querySelector('input[name="email"]'), {
      target: { value: 'ana@correo.com' },
    });
    fireEvent.change(document.querySelector('select[name="tipoConsulta"]'), {
      target: { value: 'equipo' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    // Completa los campos del paso 2 e intenta enviar
    fireEvent.change(document.querySelector('input[name="asunto"]'), {
      target: { value: 'Cotización de dron' },
    });
    fireEvent.change(document.querySelector('textarea[name="mensaje"]'), {
      target: { value: 'Solicito cotización para equipo agrícola.' },
    });
    fireEvent.click(
      screen.getByLabelText('Acepto ser contactado por 4 Nexus.')
    );
    fireEvent.click(screen.getByRole('button', { name: /Enviar mensaje/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'No pudimos enviar tu mensaje. Intenta nuevamente.'
    );
  });
});