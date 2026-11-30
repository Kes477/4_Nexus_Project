import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FormularioSolicitudReparacion from './FormularioSolicitudReparacion';
import { solicitarReparacion } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar el envío de solicitudes
vi.mock('../../api/reparacionesService', () => ({
  solicitarReparacion: vi.fn(),
}));

// Datos simulados del equipo seleccionado por el cliente
const equipoMock = {
  id: 15,
  marca: 'DJI',
  modelo: 'Air 3',
  numero_serie: 'SN-AIR3-015',
};

describe('FormularioSolicitudReparacion', () => {
  let onCancelarMock;
  let onSolicitudCreadaMock;

  beforeEach(() => {
    // Limpia mocks y prepara callbacks antes de cada prueba
    vi.restoreAllMocks();
    onCancelarMock = vi.fn();
    onSolicitudCreadaMock = vi.fn();
  });

  test('muestra datos del equipo y valida que la descripción no esté vacía', () => {
    render(
      <FormularioSolicitudReparacion
        equipo={equipoMock}
        onCancelar={onCancelarMock}
        onSolicitudCreada={onSolicitudCreadaMock}
      />
    );

    // Verifica datos del equipo y texto de respaldo sin número de serie
    expect(screen.getByText(/DJI/i)).toBeTruthy();
    expect(screen.getByText(/Air 3/i)).toBeTruthy();
    expect(screen.getByText(/SN-AIR3-015/i)).toBeTruthy();

    // Envía vacío para comprobar validación obligatoria
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    const alerta = screen.getByRole('alert');
    expect(alerta.textContent).toContain(
      'La descripción del problema es obligatoria.'
    );
    expect(solicitarReparacion).not.toHaveBeenCalled();
  });

  test('envía la solicitud con la descripción recortada y dispara onSolicitudCreada', async () => {
    const ordenCreada = { id: 901, estado: 'RECIBIDA' };
    solicitarReparacion.mockResolvedValue(ordenCreada);

    render(
      <FormularioSolicitudReparacion
        equipo={equipoMock}
        onCancelar={onCancelarMock}
        onSolicitudCreada={onSolicitudCreadaMock}
      />
    );

    const textarea = screen.getByLabelText(/Descripción del problema \*/i);
    fireEvent.change(textarea, {
      target: { value: '  Un motor vibra al acelerar  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    await waitFor(() => {
      expect(solicitarReparacion).toHaveBeenCalledWith({
        equipo: 15,
        descripcion_problema: 'Un motor vibra al acelerar',
      });
      expect(onSolicitudCreadaMock).toHaveBeenCalledWith(ordenCreada);
    });
  });

  test('muestra error del backend si falla el registro y permite cancelar', async () => {
    solicitarReparacion.mockRejectedValue({
      response: {
        data: { descripcion_problema: ['Descripción demasiado corta.'] },
      },
    });

    render(
      <FormularioSolicitudReparacion
        equipo={{ ...equipoMock, numero_serie: '' }}
        onCancelar={onCancelarMock}
        onSolicitudCreada={onSolicitudCreadaMock}
      />
    );

    // Verifica respaldo cuando no hay número de serie
    expect(screen.getByText(/No registrado/i)).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Descripción del problema \*/i), {
      target: { value: 'Falla' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Descripción demasiado corta.');

    // Comprueba acción del botón Cancelar
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancelarMock).toHaveBeenCalledTimes(1);
  });
});