import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ClienteReparaciones from './ClienteReparaciones';
import { obtenerOrdenes, obtenerOrdenPorId } from '../../api/reparacionesService';

// Simula el servicio de reparaciones para controlar listado y consulta por ID
vi.mock('../../api/reparacionesService', () => ({
  obtenerOrdenes: vi.fn(),
  obtenerOrdenPorId: vi.fn(),
}));

// Simula DetalleReparacion y sus helpers exportados para aislar la vista principal
vi.mock('./DetalleReparacion', () => ({
  default: ({ orden, onCerrar }) => (
    <div data-testid="detalle-reparacion">
      <span>Detalle de reparación #{orden.id}</span>
      <span>{orden.descripcion_problema}</span>
      <button type="button" onClick={onCerrar}>
        Cerrar detalle reparación
      </button>
    </div>
  ),
  nombreEquipo: (orden) =>
    orden.equipo_detalle
      ? `${orden.equipo_detalle.marca || ''} ${orden.equipo_detalle.modelo || ''}`.trim()
      : `Equipo #${orden.equipo}`,
  formatearFecha: (fecha) => fecha || 'Sin registrar',
}));

// Datos simulados de órdenes activas y cerradas (históricas)
const ordenesMock = [
  {
    id: 301,
    estado: 'EN_REPARACION',
    equipo_detalle: { marca: 'DJI', modelo: 'Mavic 3', numero_serie: 'SN-301' },
    tecnico_nombre: 'Carlos Sosa',
    descripcion_problema: 'Brazo trasero golpeado',
    fecha_recepcion: '2026-11-20',
    fecha_cierre: null,
  },
  {
    id: 302,
    estado: 'ENTREGADA',
    equipo_detalle: { marca: 'Autel', modelo: 'EVO Lite+', numero_serie: 'SN-302' },
    tecnico_nombre: 'Ana López',
    descripcion_problema: 'Cambio de batería y calibración',
    fecha_recepcion: '2026-11-05',
    fecha_cierre: '2026-11-12',
  },
];

describe('ClienteReparaciones', () => {
  beforeEach(() => {
    // Limpia mocks antes de cada prueba
    vi.restoreAllMocks();
  });

  test('muestra reparaciones activas por defecto y filtra por texto o estado', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);

    render(<ClienteReparaciones />);

    // Verifica que solo aparezca la orden activa #301 y no la cerrada #302
    expect(await screen.findByText('Mis reparaciones')).toBeTruthy();
    expect(screen.getByText('#301')).toBeTruthy();
    expect(screen.getByText('Reparaciones activas')).toBeTruthy();
    expect(screen.queryByText('#302')).toBeNull();

    // Filtra por texto en el buscador
    const buscador = screen.getByLabelText('Buscar reparaciones');
    fireEvent.change(buscador, { target: { value: 'Autel' } });
    expect(screen.getByText('No hay reparaciones para mostrar')).toBeTruthy();

    // Limpia la búsqueda y filtra por estado En reparación
    fireEvent.change(buscador, { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Filtrar por estado'), {
      target: { value: 'EN_REPARACION' },
    });
    expect(screen.getByText('#301')).toBeTruthy();
  });

  test('muestra reparaciones cerradas cuando historial es true y abre su detalle', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);
    obtenerOrdenPorId.mockResolvedValue(ordenesMock[1]);

    render(<ClienteReparaciones historial />);

    // Verifica título histórico, columna Cierre y orden cerrada #302
    expect(await screen.findByText('Historial de reparaciones')).toBeTruthy();
    expect(screen.getByText('Reparaciones cerradas')).toBeTruthy();
    expect(screen.getByText('Cierre')).toBeTruthy();
    expect(screen.getByText('#302')).toBeTruthy();
    expect(screen.queryByText('#301')).toBeNull();

    // Abre y cierra el detalle de la reparación #302
    fireEvent.click(screen.getByRole('button', { name: /Ver detalle/i }));
    expect(
      await screen.findByText('Detalle de reparación #302')
    ).toBeTruthy();
    expect(screen.getByText('Cambio de batería y calibración')).toBeTruthy();

    fireEvent.click(
      screen.getByRole('button', { name: 'Cerrar detalle reparación' })
    );
    expect(screen.queryByText('Detalle de reparación #302')).toBeNull();
  });

  test('muestra alerta de error cuando falla obtenerOrdenes', async () => {
    obtenerOrdenes.mockRejectedValue({
      response: { data: { detail: 'No se pudo conectar al servicio.' } },
    });

    render(<ClienteReparaciones />);

    // Verifica que el mensaje de error se muestre en el rol alert
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('No se pudo conectar al servicio.');
  });
});