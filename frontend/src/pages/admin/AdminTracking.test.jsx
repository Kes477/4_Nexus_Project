import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AdminTracking from './AdminTracking';

// Simula componentes UI compartidos para aislar la vista de monitoreo en vivo
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, type = 'button' }) => (
    <button type={type} onClick={onClick}>
      {children}
    </button>
  ),
  ProgressBar: ({ current, max }) => (
    <div
      role="progressbar"
      aria-valuenow={current}
      aria-valuemax={max}
      data-testid={`progress-${current}`}
    >
      {current}/{max}
    </div>
  ),
}));

describe('AdminTracking', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('renderiza el encabezado, el estado en vivo y el área del mapa', () => {
    render(<AdminTracking onFinish={vi.fn()} />);

    expect(screen.getByText('Monitoreo en Vivo')).toBeTruthy();
    expect(screen.getByText('Estado: En Vuelo (Activo)')).toBeTruthy();
    expect(screen.getByText('Ruta de Vuelo en Progreso')).toBeTruthy();
  });

  test('muestra la telemetría del dron (batería, tanque, velocidad y altitud)', () => {
    render(<AdminTracking onFinish={vi.fn()} />);

    expect(screen.getByText('Telemetría del Dron')).toBeTruthy();

    expect(screen.getByText('Batería')).toBeTruthy();
    expect(screen.getByText('42%')).toBeTruthy();

    expect(screen.getByText('Tanque Químico')).toBeTruthy();
    expect(screen.getByText('30%')).toBeTruthy();

    expect(screen.getByText('Velocidad')).toBeTruthy();
    expect(screen.getByText('18 km/h')).toBeTruthy();

    expect(screen.getByText('Altitud')).toBeTruthy();
    expect(screen.getByText('45 m')).toBeTruthy();

    const barras = screen.getAllByRole('progressbar');
    expect(barras.length).toBe(2);
    expect(barras[0].getAttribute('aria-valuenow')).toBe('42');
    expect(barras[1].getAttribute('aria-valuenow')).toBe('30');
  });

  test('renderiza los botones de acción y ejecuta onFinish al simular fin de servicio', () => {
    const onFinish = vi.fn();
    render(<AdminTracking onFinish={onFinish} />);

    expect(screen.getByRole('button', { name: /Pausar Servicio/i })).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Comunicar con Piloto/i })
    ).toBeTruthy();

    const btnFin = screen.getByRole('button', {
      name: /Simular Fin de Servicio/i,
    });
    fireEvent.click(btnFin);

    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});