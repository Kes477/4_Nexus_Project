import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PilotoHistorial from './PilotoHistorial';

// Simula componentes UI compartidos para aislar el historial de calificaciones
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
  Stars: ({ rating }) => <span>Estrellas: {rating}</span>,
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
  Select: ({ options, value, onChange }) => (
    <select aria-label="Calificación" value={value} onChange={onChange}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

// Datos simulados con servicios de vuelo calificados, sin calificar y uno técnico
const historialMock = [
  {
    id: 5,
    tipo_servicio: 'fotografia',
    fecha_programada: '2026-11-18',
    duracion: 2.5,
    calificacion: 5,
    comentario: 'Excelente cobertura aérea.',
  },
  {
    id: 6,
    tipo_servicio: 'fotografia',
    fecha_programada: '2026-11-22',
    duracion: 1.0,
    calificacion: null,
    comentario: null,
  },
  {
    id: 7,
    tipo_servicio: 'mantenimiento_tecnico',
    fecha_programada: '2026-11-20',
    duracion: 3.0,
    calificacion: 2,
    comentario: 'Servicio técnico que debe filtrarse.',
  },
];

describe('PilotoHistorial', () => {
  beforeEach(() => {
    // Limpia mocks y almacenamiento local antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
  });

  test('muestra alerta de error si falla la carga del historial', async () => {
    // Simula respuesta fallida del endpoint de historial
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false });

    render(<PilotoHistorial />);

    // Verifica el mensaje de error dentro de la alerta
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain(
      'Error al cargar el historial. Verifica tu conexión.'
    );
  });

  test('excluye servicios técnicos, calcula promedio y filtra por calificación', async () => {
    // Simula respuesta exitosa con servicios de vuelo y un servicio técnico
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => historialMock,
    });

    render(<PilotoHistorial />);

    // Verifica código formateado, promedio (5.0) y exclusión del servicio técnico
    expect(await screen.findByText('MIS-0005')).toBeTruthy();
expect(screen.getAllByText('5.0').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('MIS-0006')).toBeTruthy();
    expect(screen.queryByText('MIS-0007')).toBeNull();
    expect(screen.queryByText('Servicio técnico que debe filtrarse.')).toBeNull();

    // Filtra solo por servicios calificados usando el selector
    fireEvent.change(screen.getByLabelText('Calificación'), {
      target: { value: 'CALIFICADOS' },
    });
    expect(screen.getByText('MIS-0005')).toBeTruthy();
    expect(screen.queryByText('MIS-0006')).toBeNull();

    // Filtra por servicios sin calificar y comprueba la etiqueta correspondiente
    fireEvent.change(screen.getByLabelText('Calificación'), {
      target: { value: 'SIN_CALIFICAR' },
    });
    expect(screen.getByText('MIS-0006')).toBeTruthy();
    expect(screen.getByText('Sin calificar')).toBeTruthy();
    expect(screen.queryByText('MIS-0005')).toBeNull();
  });
});