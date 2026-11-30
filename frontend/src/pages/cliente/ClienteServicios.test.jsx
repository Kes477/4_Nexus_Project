import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ClienteServicios from './ClienteServicios';
import { obtenerDirecciones } from '../../api/direccionService';

// Simula el servicio de direcciones guardadas del cliente
vi.mock('../../api/direccionService', () => ({
  obtenerDirecciones: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el flujo de servicios del cliente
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
  Input: ({ value, onChange, placeholder, type = 'text', required }) => (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
    />
  ),
  Select: ({ options, value, onChange }) => (
    <select value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
  Stepper: ({ steps, currentStep }) => (
    <div data-testid="stepper">
      Paso {currentStep + 1}: {steps[currentStep]}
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

// Datos simulados del catálogo de servicios, perfil, direcciones y misiones
const catalogoMock = [
  {
    id: 50,
    nombre: 'Fumigación Agrícola',
    tipo_producto: 'SERVICIO',
    categoria: 'fumigacion',
    precio_desde: '4500.00',
  },
];

const misionesMock = [
  {
    id: 1,
    producto: 50,
    categoria: 'Fumigación Agrícola',
    ubicacion: 'Valle de Sula',
    estado: 'COMPLETADA',
    fecha_programada: '2026-11-12',
    descripcion: 'Aplicación foliar',
    piloto_nombre: 'Carlos Sosa',
    piloto_email: 'piloto@4nexus.hn',
    piloto_telefono: '99887766',
    piloto_licencia: 'LIC-HN-101',
    piloto_horas_vuelo: 120.5,
    piloto_certificacion: 'Operador UAS',
    esta_calificada: false,
  },
  {
    id: 2,
    producto: 50,
    categoria: 'Fumigación Agrícola',
    ubicacion: 'Tegucigalpa',
    estado: 'PENDIENTE',
    fecha_programada: '2026-11-28',
    descripcion: 'Inspección previa',
    piloto_nombre: '',
    piloto_email: '',
    esta_calificada: false,
  },
];

const direccionesMock = [
  { id: 1, linea_direccion1: 'Finca El Paraíso', ubicacion_texto: 'Danlí' },
];

describe('ClienteServicios', () => {
  beforeEach(() => {
    // Limpia mocks, almacenamiento local y configura direcciones por defecto
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
    obtenerDirecciones.mockResolvedValue(direccionesMock);
  });

  function mockFetchServicios(extraHandler) {
    // Responde a perfil, catálogo de servicios, misiones y endpoints de acción
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (extraHandler) {
        const custom = await extraHandler(url, opts);
        if (custom) return custom;
      }
      if (url.includes('/auth/perfil/')) {
        return { ok: true, json: async () => ({ email: 'cliente@4nexus.hn' }) };
      }
      if (url.includes('/catalogo/productos/')) {
        return { ok: true, json: async () => catalogoMock };
      }
      if (url.includes('/pilotos/misiones/')) {
        return { ok: true, json: async () => misionesMock };
      }
      return { ok: false, json: async () => ({}) };
    });
  }

  test('filtra servicios por pestaña y muestra modal de información del piloto', async () => {
    mockFetchServicios();

    render(<ClienteServicios />);

    // Verifica que ambos servicios aparezcan en Todos
    expect((await screen.findAllByText('Fumigación Agrícola')).length).toBeGreaterThanOrEqual(2);

    // Filtra por la pestaña En Revisión y comprueba que solo quede el pendiente
    fireEvent.click(screen.getByRole('button', { name: /En Revisión/i }));
    expect(screen.getByText('Tegucigalpa')).toBeTruthy();
    expect(screen.queryByText('Valle de Sula')).toBeNull();

    // Vuelve a Todos y abre el modal de información del piloto
    fireEvent.click(screen.getByRole('button', { name: /Todos/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Piloto$/i }));

    expect(
      screen.getByRole('dialog', { name: 'Información del Piloto' })
    ).toBeTruthy();
    expect(screen.getByText(/LIC-HN-101/i)).toBeTruthy();
  });

  test('completa los 3 pasos del stepper y envía una nueva solicitud de servicio', async () => {
    const fetchSpy = mockFetchServicios(async (url, opts) => {
      if (url.endsWith('/pilotos/misiones/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ id: 99 }) };
      }
      return null;
    });

    render(<ClienteServicios />);
    await screen.findByText('Valle de Sula');

    // Paso 1: selecciona servicio y ubicación
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: '50' } });
    fireEvent.change(selects[1], {
      target: { value: 'Finca El Paraíso, Danlí' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    // Paso 2: selecciona fecha y hora
    const fechaInput = document.querySelector('input[type="date"]');
    const horaInput = document.querySelector('input[type="time"]');
    fireEvent.change(fechaInput, { target: { value: '2026-12-10' } });
    fireEvent.change(horaInput, { target: { value: '08:30' } });
    fireEvent.click(screen.getByRole('button', { name: /Revisar/i }));

    // Paso 3: revisa resumen y envía solicitud
    expect(screen.getByText(/Finca El Paraíso, Danlí/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Enviar/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/pilotos/misiones/'),
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(await screen.findByText('Solicitud Enviada')).toBeTruthy();
  });

  test('califica un servicio completado desde el modal y muestra confirmación', async () => {
    mockFetchServicios(async (url, opts) => {
      if (url.includes('/catalogo/resenias/') && opts?.method === 'POST') {
        return {
          ok: true,
          headers: { get: () => 'application/json' },
          json: async () => ({ id: 1 }),
        };
      }
      return null;
    });

    render(<ClienteServicios />);
    await screen.findByText('Valle de Sula');

    // Abre el modal Calificar, escribe un comentario y envía
    fireEvent.click(screen.getByRole('button', { name: /^Calificar$/i }));
    expect(
      screen.getByRole('dialog', { name: 'Calificar Servicio' })
    ).toBeTruthy();

    fireEvent.change(
      screen.getByPlaceholderText('Cuéntanos qué tal estuvo el servicio...'),
      { target: { value: 'Muy buen trabajo en campo.' } }
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Enviar Calificación' })
    );

    const alertas = await screen.findAllByRole('alert');
    expect(
      alertas.some((a) => a.textContent.includes('¡Gracias por tu calificación!'))
    ).toBe(true);
  });
});