import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ActualizarEstadoOrden from './ActualizarEstadoOrden';
import { cambiarEstadoOrden } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar las actualizaciones de estado
vi.mock('../../api/reparacionesService', () => ({
  cambiarEstadoOrden: vi.fn(),
}));

describe('ActualizarEstadoOrden', () => {
  let onActualizadaMock;
  let onOcupadoMock;

  beforeEach(() => {
    // Limpia mocks y callbacks antes de cada prueba
    vi.restoreAllMocks();
    onActualizadaMock = vi.fn();
    onOcupadoMock = vi.fn();
  });

  test('muestra mensaje de orden finalizada sin formulario de transición', () => {
    render(
      <ActualizarEstadoOrden
        orden={{ id: 1, estado: 'FINALIZADA' }}
        onActualizada={onActualizadaMock}
        onOcupado={onOcupadoMock}
      />
    );

    // Verifica el texto correspondiente a una orden ya finalizada
    expect(
      screen.getByText(
        'La reparación ha finalizado y está pendiente de gestión administrativa.'
      )
    ).toBeTruthy();
    expect(screen.queryByLabelText(/Nuevo estado/i)).toBeNull();
  });

  test('muestra mensaje cuando el estado no admite más actualizaciones técnicas', () => {
    render(
      <ActualizarEstadoOrden
        orden={{ id: 2, estado: 'ENTREGADA' }}
        onActualizada={onActualizadaMock}
        onOcupado={onOcupadoMock}
      />
    );

    // Comprueba el aviso para estados fuera de las transiciones configuradas
    expect(
      screen.getByText('Esta orden no admite más actualizaciones técnicas.')
    ).toBeTruthy();
  });

  test('actualiza estado y observaciones, limpia campos y notifica callbacks', async () => {
    const ordenActualizada = {
      id: 10,
      estado: 'EN_DIAGNOSTICO',
      estado_nombre: 'En diagnóstico',
    };
    cambiarEstadoOrden.mockResolvedValue(ordenActualizada);

    render(
      <ActualizarEstadoOrden
        orden={{ id: 10, estado: 'RECIBIDA', estado_nombre: 'Recibida' }}
        onActualizada={onActualizadaMock}
        onOcupado={onOcupadoMock}
      />
    );

    // Selecciona nuevo estado, escribe observaciones y envía el formulario
    const selectEstado = screen.getByLabelText(/Nuevo estado/i);
    const textareaObs = screen.getByLabelText(/Observaciones técnicas/i);

    fireEvent.change(selectEstado, { target: { value: 'EN_DIAGNOSTICO' } });
    fireEvent.change(textareaObs, {
      target: { value: 'Revisión de ESC y motores' },
    });
    expect(screen.getByText(/25\/5000 caracteres/i)).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: /Guardar actualización/i })
    );

    await waitFor(() => {
      expect(cambiarEstadoOrden).toHaveBeenCalledWith(
        10,
        'EN_DIAGNOSTICO',
        'Revisión de ESC y motores'
      );
      expect(onOcupadoMock).toHaveBeenCalledWith(true);
      expect(onOcupadoMock).toHaveBeenCalledWith(false);
      expect(onActualizadaMock).toHaveBeenCalledWith(ordenActualizada);
      expect(selectEstado.value).toBe('');
      expect(textareaObs.value).toBe('');
    });
  });

  test('muestra el mensaje de error detallado devuelto por el backend', async () => {
    cambiarEstadoOrden.mockRejectedValue({
      response: {
        data: {
          detail: 'Transición de estado no permitida.',
        },
      },
    });

    render(
      <ActualizarEstadoOrden
        orden={{ id: 12, estado: 'EN_REPARACION' }}
        onActualizada={onActualizadaMock}
        onOcupado={onOcupadoMock}
      />
    );

    // Intenta guardar el cambio de estado y comprueba la alerta de error
    fireEvent.change(screen.getByLabelText(/Nuevo estado/i), {
      target: { value: 'FINALIZADA' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Guardar actualización/i })
    );

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Transición de estado no permitida.');
    expect(onActualizadaMock).not.toHaveBeenCalled();
  });
});