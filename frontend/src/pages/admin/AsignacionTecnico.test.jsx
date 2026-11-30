import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AsignacionTecnico from './AsignacionTecnico';
import {
  obtenerTecnicosDisponibles,
  asignarTecnico,
} from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar técnicos disponibles y asignación
vi.mock('../../api/reparacionesService', () => ({
  obtenerTecnicosDisponibles: vi.fn(),
  asignarTecnico: vi.fn(),
}));

const ordenBaseMock = {
  id: 50,
  estado: 'RECIBIDA',
  tecnico: null,
  tecnico_nombre: null,
};

const tecnicosMock = [
  { id: 7, nombre: 'Carlos Mendoza', especialidad_tecnica: 'Electrónica y Gimbal' },
  { id: 8, nombre: 'Elena Vargas', especialidad_tecnica: 'Motores y Propulsión' },
];

describe('AsignacionTecnico', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    obtenerTecnicosDisponibles.mockReset();
    asignarTecnico.mockReset();
  });

  test('muestra mensaje de orden cerrada y no consulta técnicos cuando está ENTREGADA o CANCELADA', () => {
    render(
      <AsignacionTecnico
        orden={{ ...ordenBaseMock, estado: 'ENTREGADA' }}
        onAsignado={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(screen.getByText('Asignación de técnico')).toBeTruthy();
    expect(
      screen.getByText(
        'No se puede modificar el técnico de una orden cerrada.'
      )
    ).toBeTruthy();
    expect(obtenerTecnicosDisponibles).not.toHaveBeenCalled();
  });

  test('muestra estado de carga y luego lista los técnicos disponibles', async () => {
    obtenerTecnicosDisponibles.mockResolvedValue(tecnicosMock);

    render(
      <AsignacionTecnico
        orden={ordenBaseMock}
        onAsignado={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(screen.getByText('Consultando técnicos disponibles...')).toBeTruthy();

    expect(
      await screen.findByRole('option', {
        name: /Carlos Mendoza — Electrónica y Gimbal/i,
      })
    ).toBeTruthy();
    expect(
      screen.getByRole('option', {
        name: /Elena Vargas — Motores y Propulsión/i,
      })
    ).toBeTruthy();

    // Sin técnico seleccionado, el botón principal debe estar deshabilitado
    const btnGuardar = screen.getByRole('button', { name: /Asignar técnico/i });
    expect(btnGuardar.disabled).toBe(true);
  });

  test('muestra aviso cuando no hay técnicos disponibles', async () => {
    obtenerTecnicosDisponibles.mockResolvedValue([]);

    render(
      <AsignacionTecnico
        orden={ordenBaseMock}
        onAsignado={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    expect(
      await screen.findByText('No hay técnicos disponibles.')
    ).toBeTruthy();
  });

  test('asigna un técnico, notifica onAsignado y onOcupado, y muestra mensaje de éxito', async () => {
    obtenerTecnicosDisponibles.mockResolvedValue(tecnicosMock);
    const ordenActualizada = {
      ...ordenBaseMock,
      tecnico: 7,
      tecnico_nombre: 'Carlos Mendoza',
      estado: 'EN_DIAGNOSTICO',
    };
    asignarTecnico.mockResolvedValue(ordenActualizada);

    const onAsignado = vi.fn();
    const onOcupado = vi.fn();

    render(
      <AsignacionTecnico
        orden={ordenBaseMock}
        onAsignado={onAsignado}
        onOcupado={onOcupado}
      />
    );

    const selector = await screen.findByLabelText('Técnico disponible');
    fireEvent.change(selector, { target: { value: '7' } });

    const btnGuardar = screen.getByRole('button', { name: /Asignar técnico/i });
    expect(btnGuardar.disabled).toBe(false);

    fireEvent.click(btnGuardar);

    await waitFor(() => {
      expect(asignarTecnico).toHaveBeenCalledWith(50, '7');
      expect(onAsignado).toHaveBeenCalledWith(ordenActualizada);
      expect(onOcupado).toHaveBeenCalledWith(true);
      expect(onOcupado).toHaveBeenLastCalledWith(false);
    });

    const estado = await screen.findByRole('status');
    expect(estado.textContent).toBe('Técnico asignado correctamente.');
  });

  test('muestra opción deshabilitada para técnico actual no disponible y permite reasignar', async () => {
    obtenerTecnicosDisponibles.mockResolvedValue(tecnicosMock);
    asignarTecnico.mockResolvedValue({
      ...ordenBaseMock,
      tecnico: 8,
      tecnico_nombre: 'Elena Vargas',
    });

    render(
      <AsignacionTecnico
        orden={{
          ...ordenBaseMock,
          tecnico: 99,
          tecnico_nombre: 'Técnico Ocupado',
        }}
        onAsignado={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    const opcionNoDisponible = await screen.findByRole('option', {
      name: /Técnico Ocupado — No disponible/i,
    });
    expect(opcionNoDisponible.disabled).toBe(true);

    // Cuando ya hay técnico asignado, el botón muestra "Reasignar técnico"
    expect(
      screen.getByRole('button', { name: /Reasignar técnico/i })
    ).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Técnico disponible'), {
      target: { value: '8' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reasignar técnico/i }));

    await waitFor(() => {
      expect(asignarTecnico).toHaveBeenCalledWith(50, '8');
    });
  });

  test('muestra alerta de error cuando falla asignarTecnico o cargar técnicos', async () => {
    obtenerTecnicosDisponibles.mockResolvedValue(tecnicosMock);
    asignarTecnico.mockRejectedValue({
      response: { data: { detail: 'El técnico ya alcanzó su límite.' } },
    });

    render(
      <AsignacionTecnico
        orden={ordenBaseMock}
        onAsignado={vi.fn()}
        onOcupado={vi.fn()}
      />
    );

    const selector = await screen.findByLabelText('Técnico disponible');
    fireEvent.change(selector, { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: /Asignar técnico/i }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toBe('El técnico ya alcanzó su límite.');

    // Recarga técnicos con el botón "Actualizar técnicos"
    fireEvent.click(screen.getByRole('button', { name: /Actualizar técnicos/i }));
    await waitFor(() => {
      expect(obtenerTecnicosDisponibles).toHaveBeenCalledTimes(2);
    });
  });
});