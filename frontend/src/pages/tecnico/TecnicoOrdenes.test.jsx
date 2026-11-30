import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TecnicoOrdenes from './TecnicoOrdenes';
import { obtenerOrdenes, obtenerOrdenPorId } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar consultas de órdenes
vi.mock('../../api/reparacionesService', () => ({
  obtenerOrdenes: vi.fn(),
  obtenerOrdenPorId: vi.fn(),
}));

// Simula ActualizarEstadoOrden para probar la actualización desde el detalle
vi.mock('./ActualizarEstadoOrden', () => ({
  default: ({ orden, onActualizada }) => (
    <div data-testid="actualizar-estado-orden">
      <span>Estado en hijo: {orden.estado}</span>
      <button
        type="button"
        onClick={() =>
          onActualizada({
            ...orden,
            estado: 'EN_REPARACION',
            observaciones: 'Cambio de brazo delantero',
          })
        }
      >
        Simular cambio estado
      </button>
    </div>
  ),
}));

// Simula CotizacionReparacion para evitar llamadas extra dentro del detalle
vi.mock('../../components/cliente/CotizacionReparacion', () => ({
  default: ({ orden }) => (
    <div data-testid="cotizacion-reparacion">Cotización orden #{orden.id}</div>
  ),
}));

// Datos simulados de órdenes de servicio técnico
const ordenesMock = [
  {
    id: 101,
    cliente_nombre: 'Ana López',
    equipo_detalle: { marca: 'DJI', modelo: 'Mavic 3', numero_serie: 'SN-101' },
    fecha_recepcion: '2026-11-20T14:30:00Z',
    estado: 'EN_DIAGNOSTICO',
    descripcion_problema: 'Falla en gimbal al encender',
    observaciones: 'Revisión inicial pendiente',
    tecnico_nombre: 'Carlos Sosa',
  },
  {
    id: 102,
    cliente_nombre: 'Finca Verde',
    equipo_detalle: { marca: 'Autel', modelo: 'EVO II', numero_serie: 'SN-102' },
    fecha_recepcion: '2026-11-22T09:15:00Z',
    estado: 'FINALIZADA',
    descripcion_problema: 'Calibración de sensores RTK',
    observaciones: 'Calibración completada',
    tecnico_nombre: 'Carlos Sosa',
  },
];

describe('TecnicoOrdenes', () => {
  beforeEach(() => {
    // Limpia mocks antes de cada prueba
    vi.restoreAllMocks();
  });

  test('muestra estado vacío cuando no hay órdenes asignadas', async () => {
    obtenerOrdenes.mockResolvedValue([]);

    render(<TecnicoOrdenes />);

    // Verifica el mensaje cuando la lista está vacía
    expect(await screen.findByText('No tienes órdenes asignadas')).toBeTruthy();
  });

  test('filtra órdenes por búsqueda y por estado', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);

    render(<TecnicoOrdenes />);

    // Espera a que carguen ambas órdenes
    expect(await screen.findByText('#101')).toBeTruthy();
    expect(screen.getByText('#102')).toBeTruthy();

    // Filtra por texto buscando el nombre del cliente
    const buscador = screen.getByLabelText('Buscar órdenes');
    fireEvent.change(buscador, { target: { value: 'Finca Verde' } });
    expect(screen.getByText('#102')).toBeTruthy();
    expect(screen.queryByText('#101')).toBeNull();

    // Limpia la búsqueda y filtra por estado En diagnóstico
    fireEvent.change(buscador, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filtrar por estado'), {
      target: { value: 'EN_DIAGNOSTICO' },
    });
    expect(screen.getByText('#101')).toBeTruthy();
    expect(screen.queryByText('#102')).toBeNull();
  });

  test('abre el detalle de una orden, actualiza estado y permite cerrarlo', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);
    obtenerOrdenPorId.mockResolvedValue(ordenesMock[0]);

    render(<TecnicoOrdenes />);
    await screen.findByText('#101');

    // Abre el detalle de la orden #101
    const botonesDetalle = screen.getAllByRole('button', { name: /Ver detalle/i });
    fireEvent.click(botonesDetalle[0]);

    expect(
      await screen.findByText('Detalle de la orden #101')
    ).toBeTruthy();
    expect(screen.getByText('Falla en gimbal al encender')).toBeTruthy();

    // Simula la actualización de estado desde el componente hijo
    fireEvent.click(
      screen.getByRole('button', { name: 'Simular cambio estado' })
    );

    expect(
      await screen.findByText('Orden #101 actualizada correctamente.')
    ).toBeTruthy();
    expect(screen.getByText('Cambio de brazo delantero')).toBeTruthy();

    // Cierra el panel de detalle
    fireEvent.click(screen.getByRole('button', { name: /Cerrar detalle/i }));
    expect(screen.queryByText('Detalle de la orden #101')).toBeNull();
  });

  test('muestra alerta de error si falla la consulta de órdenes', async () => {
    obtenerOrdenes.mockRejectedValue({
      response: { data: { detail: 'Error de conexión con el servidor.' } },
    });

    render(<TecnicoOrdenes />);

    // Verifica que se muestre el mensaje de error en el rol alert
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('Error de conexión con el servidor.');
  });
});