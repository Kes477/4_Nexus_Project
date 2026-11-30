import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import DetalleReparacion from './DetalleReparacion';

// Simula CotizacionReparacion para aislar la vista de detalle y progreso
vi.mock('../../components/cliente/CotizacionReparacion', () => ({
  default: ({ orden, modo }) => (
    <div data-testid="cotizacion-reparacion">
      Cotización #{orden.id} ({modo})
    </div>
  ),
}));

// Datos simulados de una orden de reparación en progreso
const ordenBaseMock = {
  id: 501,
  estado: 'EN_REPARACION',
  estado_nombre: 'En reparación',
  equipo: 12,
  equipo_detalle: {
    marca: 'DJI',
    modelo: 'Mavic 3',
    numero_serie: 'SN-DJI-501',
  },
  tecnico_nombre: 'Carlos Sosa',
  fecha_recepcion: '2026-11-20T14:30:00Z',
  fecha_cierre: null,
  descripcion_problema: 'Falla en gimbal tras aterrizaje brusco',
  observaciones: 'Se solicitó pieza de reemplazo',
};

describe('DetalleReparacion', () => {
  let onCerrarMock;

  beforeEach(() => {
    // Limpia mocks y prepara callback de cierre antes de cada prueba
    vi.restoreAllMocks();
    onCerrarMock = vi.fn();
  });

  test('no renderiza nada cuando orden es null o undefined', () => {
    const { container } = render(
      <DetalleReparacion orden={null} onCerrar={onCerrarMock} />
    );

    // Verifica que el contenedor quede vacío sin orden seleccionada
    expect(container.firstChild).toBeNull();
  });

  test('muestra datos de la orden, etapas de progreso y permite cerrar el detalle', () => {
    render(<DetalleReparacion orden={ordenBaseMock} onCerrar={onCerrarMock} />);

    // Comprueba encabezado, información técnica, observaciones y cotización
    expect(screen.getByText('Orden de servicio #501')).toBeTruthy();
    expect(screen.getByText('DJI Mavic 3')).toBeTruthy();
    expect(screen.getByText('SN-DJI-501')).toBeTruthy();
    expect(screen.getAllByText('En reparación').length).toBe(2);
    expect(screen.getByText('Carlos Sosa')).toBeTruthy();
    expect(
      screen.getByText('Falla en gimbal tras aterrizaje brusco')
    ).toBeTruthy();
    expect(screen.getByText('Se solicitó pieza de reemplazo')).toBeTruthy();
    expect(screen.getByText('Cotización #501 (cliente)')).toBeTruthy();

    // Verifica las 5 etapas del progreso de reparación
    expect(screen.getByText('Recibida')).toBeTruthy();
    expect(screen.getByText('En diagnóstico')).toBeTruthy();
    expect(screen.getByText('Finalizada')).toBeTruthy();
    expect(screen.getByText('Entregada')).toBeTruthy();

    // Dispara onCerrar al pulsar el botón Cerrar detalle
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar detalle' }));
    expect(onCerrarMock).toHaveBeenCalledTimes(1);
  });

  test('muestra aviso de cancelación y valores por defecto cuando faltan campos opcionales', () => {
    const ordenCanceladaMock = {
      id: 502,
      estado: 'CANCELADA',
      equipo: 88,
      equipo_detalle: null,
      tecnico_nombre: '',
      fecha_recepcion: null,
      fecha_cierre: null,
      descripcion_problema: 'Solicitud cancelada por el cliente',
      observaciones: '',
    };

    render(
      <DetalleReparacion orden={ordenCanceladaMock} onCerrar={onCerrarMock} />
    );

    // Verifica mensaje de orden cancelada y textos de respaldo
    expect(
      screen.getByText('Esta orden de reparación fue cancelada.')
    ).toBeTruthy();
    expect(screen.getByText('Equipo #88')).toBeTruthy();
    expect(screen.getByText('No registrado')).toBeTruthy();
    expect(screen.getByText('Pendiente de asignación')).toBeTruthy();
    expect(screen.getAllByText('No registrada').length).toBe(2);
    expect(
      screen.getByText('Todavía no existen observaciones.')
    ).toBeTruthy();
  });
});