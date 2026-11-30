import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CerrarOrdenServicio from './CerrarOrdenServicio';
import { cambiarEstadoOrden } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar transiciones de estado
vi.mock('../../api/reparacionesService', () => ({
  cambiarEstadoOrden: vi.fn(),
}));

describe('CerrarOrdenServicio', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    cambiarEstadoOrden.mockReset();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  test('muestra mensaje de orden cerrada cuando está ENTREGADA o CANCELADA', () => {
    const { rerender } = render(
      <CerrarOrdenServicio
        orden={{ id: 80, estado: 'ENTREGADA' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(screen.getByText('Cierre administrativo')).toBeTruthy();
    expect(
      screen.getByText('Esta orden fue entregada al cliente.')
    ).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();

    rerender(
      <CerrarOrdenServicio
        orden={{ id: 81, estado: 'CANCELADA' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
      />
    );
    expect(screen.getByText('Esta orden fue cancelada.')).toBeTruthy();
  });

  test('ofrece solo Cancelada para órdenes en proceso y Entregada/Cancelada para FINALIZADA', () => {
    const { rerender } = render(
      <CerrarOrdenServicio
        orden={{ id: 82, estado: 'EN_REPARACION' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(screen.getByRole('option', { name: 'Cancelada' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: 'Entregada' })).toBeNull();

    rerender(
      <CerrarOrdenServicio
        orden={{ id: 83, estado: 'FINALIZADA' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(screen.getByRole('option', { name: 'Entregada' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Cancelada' })).toBeTruthy();
  });

  test('no llama a cambiarEstadoOrden si el usuario cancela el diálogo de confirmación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const onActualizada = vi.fn();

    render(
      <CerrarOrdenServicio
        orden={{ id: 84, estado: 'FINALIZADA' }}
        onActualizada={onActualizada}
        onOcupado={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Operación administrativa'), {
      target: { value: 'ENTREGADA' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Confirmar entrega/i })
    );

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(cambiarEstadoOrden).not.toHaveBeenCalled();
    expect(onActualizada).not.toHaveBeenCalled();
  });

  test('confirma entrega con observaciones, ejecuta cambiarEstadoOrden y notifica callbacks', async () => {
    const ordenActualizada = {
      id: 85,
      estado: 'ENTREGADA',
      observaciones: 'Entregada en oficina central.',
    };
    cambiarEstadoOrden.mockResolvedValue(ordenActualizada);

    const onActualizada = vi.fn();
    const onOcupado = vi.fn();

    render(
      <CerrarOrdenServicio
        orden={{ id: 85, estado: 'FINALIZADA' }}
        onActualizada={onActualizada}
        onOcupado={onOcupado}
      />
    );

    fireEvent.change(screen.getByLabelText('Operación administrativa'), {
      target: { value: 'ENTREGADA' },
    });
    fireEvent.change(
      screen.getByLabelText('Observaciones administrativas (opcional)'),
      { target: { value: 'Entregada en oficina central.' } }
    );

    fireEvent.click(
      screen.getByRole('button', { name: /Confirmar entrega/i })
    );

    await waitFor(() => {
      expect(cambiarEstadoOrden).toHaveBeenCalledWith(
        85,
        'ENTREGADA',
        'Entregada en oficina central.'
      );
      expect(onActualizada).toHaveBeenCalledWith(ordenActualizada);
      expect(onOcupado).toHaveBeenCalledWith(true);
      expect(onOcupado).toHaveBeenLastCalledWith(false);
    });
  });

  test('muestra alerta de error cuando cambiarEstadoOrden falla y respeta prop bloqueado', async () => {
    cambiarEstadoOrden.mockRejectedValue({
      response: { data: { detail: 'No se puede cancelar la orden en este momento.' } },
    });

    const { rerender } = render(
      <CerrarOrdenServicio
        orden={{ id: 86, estado: 'RECIBIDA' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText('Operación administrativa'), {
      target: { value: 'CANCELADA' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Confirmar cancelación/i })
    );

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toBe(
      'No se puede cancelar la orden en este momento.'
    );

    // Verifica que bloqueado deshabilita selector, textarea y botón
    rerender(
      <CerrarOrdenServicio
        orden={{ id: 86, estado: 'RECIBIDA' }}
        onActualizada={vi.fn()}
        onOcupado={vi.fn()}
        bloqueado={true}
      />
    );

    expect(screen.getByLabelText('Operación administrativa').disabled).toBe(true);
    expect(
      screen.getByLabelText('Observaciones administrativas (opcional)').disabled
    ).toBe(true);
    expect(
      screen.getByRole('button', { name: /Confirmar cancelación/i }).disabled
    ).toBe(true);
  });
});