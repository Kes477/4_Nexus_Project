import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ClienteEquipos from './ClienteEquipos';
import { obtenerEquipos, registrarEquipo } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar consulta y registro de equipos
vi.mock('../../api/reparacionesService', () => ({
  obtenerEquipos: vi.fn(),
  registrarEquipo: vi.fn(),
}));

// Simula FormularioSolicitudReparacion para probar apertura, cancelación y creación
vi.mock('./FormularioSolicitudReparacion', () => ({
  default: ({ equipo, onCancelar, onSolicitudCreada }) => (
    <div data-testid="formulario-solicitud">
      <span>Solicitando reparación para: {equipo.marca} {equipo.modelo}</span>
      <button
        type="button"
        onClick={() => onSolicitudCreada({ id: 77, estado: 'RECIBIDA' })}
      >
        Enviar solicitud
      </button>
      <button type="button" onClick={onCancelar}>
        Cancelar solicitud
      </button>
    </div>
  ),
}));

// Datos simulados de equipos registrados por el cliente
const equiposMock = [
  {
    id: 1,
    marca: 'DJI',
    modelo: 'Mini 4 Pro',
    numero_serie: 'SN-DJI-001',
  },
  {
    id: 2,
    marca: 'Autel',
    modelo: 'EVO Lite+',
    numero_serie: null,
  },
];

describe('ClienteEquipos', () => {
  beforeEach(() => {
    // Limpia mocks antes de cada prueba
    vi.restoreAllMocks();
  });

  test('muestra lista vacía cuando no hay equipos registrados', async () => {
    obtenerEquipos.mockResolvedValue([]);

    render(<ClienteEquipos />);

    // Verifica el mensaje cuando el cliente aún no tiene equipos
    expect(await screen.findByText('No tienes equipos registrados')).toBeTruthy();
  });

  test('muestra error de consulta cuando falla obtenerEquipos', async () => {
    obtenerEquipos.mockRejectedValue({
      response: { data: { detail: 'Error al consultar equipos.' } },
    });

    render(<ClienteEquipos />);

    // Comprueba que el error aparezca en el elemento con rol alert
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Error al consultar equipos.');
  });

  test('valida campos obligatorios y registra un nuevo equipo refrescando la tabla', async () => {
    obtenerEquipos
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([equiposMock[0]]);
    registrarEquipo.mockResolvedValue({ id: 1, ...equiposMock[0] });

    render(<ClienteEquipos />);
    await screen.findByText('No tienes equipos registrados');

    // Abre el formulario de registro de equipo
    fireEvent.click(screen.getByRole('button', { name: /\+ Registrar equipo/i }));

    // Envía vacío para verificar validaciones de marca y modelo
    fireEvent.click(screen.getByRole('button', { name: 'Guardar equipo' }));
    expect(screen.getByText('La marca es obligatoria.')).toBeTruthy();
    expect(screen.getByText('El modelo es obligatorio.')).toBeTruthy();

    // Completa los campos y guarda el equipo
    fireEvent.change(screen.getByLabelText(/Marca \*/i), {
      target: { value: 'DJI' },
    });
    fireEvent.change(screen.getByLabelText(/Modelo \*/i), {
      target: { value: 'Mini 4 Pro' },
    });
    fireEvent.change(screen.getByLabelText(/Número de serie/i), {
      target: { value: 'SN-DJI-001' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar equipo' }));

    await waitFor(() => {
      expect(registrarEquipo).toHaveBeenCalledWith({
        marca: 'DJI',
        modelo: 'Mini 4 Pro',
        numero_serie: 'SN-DJI-001',
      });
    });

    // Verifica mensaje de estado y fila agregada en la tabla
    const estado = await screen.findByRole('status');
    expect(estado.textContent).toContain('Equipo registrado correctamente.');
    expect(screen.getByText('SN-DJI-001')).toBeTruthy();
  });

  test('abre el formulario de solicitud de reparación y confirma la orden creada', async () => {
    obtenerEquipos.mockResolvedValue(equiposMock);

    render(<ClienteEquipos />);
    expect(await screen.findByText('SN-DJI-001')).toBeTruthy();

    // Abre solicitud de reparación para el primer equipo
    const botonesReparacion = screen.getAllByRole('button', {
      name: 'Solicitar reparación',
    });
    fireEvent.click(botonesReparacion[0]);

    expect(
      screen.getByText('Solicitando reparación para: DJI Mini 4 Pro')
    ).toBeTruthy();

    // Envía la solicitud simulada y comprueba el mensaje de confirmación
    fireEvent.click(screen.getByRole('button', { name: 'Enviar solicitud' }));

    const estado = await screen.findByRole('status');
    expect(estado.textContent).toContain(
      'Solicitud #77 registrada correctamente. Estado: RECIBIDA.'
    );
  });
});