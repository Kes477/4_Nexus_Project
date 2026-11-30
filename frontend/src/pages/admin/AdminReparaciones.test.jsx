import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminReparaciones from './AdminReparaciones';
import { obtenerOrdenes, obtenerOrdenPorId } from '../../api/reparacionesService';
import { useSesion } from '../../hooks/useSesion';

// Simula el servicio de órdenes de reparación
vi.mock('../../api/reparacionesService', () => ({
  obtenerOrdenes: vi.fn(),
  obtenerOrdenPorId: vi.fn(),
}));

// Simula el hook de sesión para controlar permisos de edición
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula AsignacionTecnico para aislar la vista principal y probar el callback onAsignado
vi.mock('./AsignacionTecnico', () => ({
  default: ({ orden, onAsignado }) => (
    <div data-testid="asignacion-tecnico">
      <span>Asignar técnico para orden #{orden.id}</span>
      <button
        type="button"
        onClick={() =>
          onAsignado({
            ...orden,
            tecnico_nombre: 'Carlos Mendoza',
            estado: 'EN_DIAGNOSTICO',
          })
        }
      >
        Simular asignación
      </button>
    </div>
  ),
}));

// Simula CerrarOrdenServicio para aislar el cierre administrativo
vi.mock('./CerrarOrdenServicio', () => ({
  default: ({ orden, onActualizada }) => (
    <div data-testid="cerrar-orden-servicio">
      <span>Cerrar orden #{orden.id}</span>
      <button
        type="button"
        onClick={() =>
          onActualizada({
            ...orden,
            estado: 'FINALIZADA',
            fecha_cierre: '2026-11-29T18:00:00Z',
          })
        }
      >
        Simular cierre
      </button>
    </div>
  ),
}));

const ordenesMock = [
  {
    id: 101,
    cliente_nombre: 'Ana Gómez',
    equipo: 10,
    equipo_detalle: {
      marca: 'DJI',
      modelo: 'Mavic 3 Pro',
      numero_serie: 'SN-DJI-001',
    },
    fecha_recepcion: '2026-11-25T14:30:00Z',
    fecha_cierre: null,
    estado: 'RECIBIDA',
    tecnico_nombre: null,
    descripcion_problema: 'Falla en estabilizador gimbal.',
    observaciones: 'Incluye control remoto.',
  },
  {
    id: 102,
    cliente_nombre: 'Luis Martínez',
    equipo: 11,
    equipo_detalle: {
      marca: 'Autel',
      modelo: 'EVO Lite+',
      numero_serie: 'SN-AUT-002',
    },
    fecha_recepcion: '2026-11-26T09:15:00Z',
    fecha_cierre: null,
    estado: 'EN_REPARACION',
    tecnico_nombre: 'Pedro Ruiz',
    descripcion_problema: 'Reemplazo de motor delantero izquierdo.',
    observaciones: '',
  },
  {
    id: 103,
    cliente_nombre: 'Sofía Castro',
    equipo: 12,
    equipo_detalle: null,
    fecha_recepcion: '2026-11-20T16:00:00Z',
    fecha_cierre: '2026-11-24T17:45:00Z',
    estado: 'FINALIZADA',
    tecnico_nombre: 'Pedro Ruiz',
    descripcion_problema: 'Calibración de sensores.',
    observaciones: 'Pruebas de vuelo superadas.',
  },
];

describe('AdminReparaciones', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => true),
    });
  });

  test('muestra el estado de carga inicial antes de resolver obtenerOrdenes', () => {
    obtenerOrdenes.mockImplementation(() => new Promise(() => {}));

    render(<AdminReparaciones />);

    expect(screen.getByText('Consultando órdenes de servicio...')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Actualizando.../i }).disabled).toBe(true);
  });

  test('renderiza indicadores calculados y el listado de órdenes cargadas', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);

    render(<AdminReparaciones />);

    expect(await screen.findByText('Listado de órdenes')).toBeTruthy();
    expect(screen.getByText('Mostrando 3 de 3 órdenes.')).toBeTruthy();

    // Verifica filas por ID, cliente y equipo
    expect(screen.getByText('#101')).toBeTruthy();
    expect(screen.getByText('Ana Gómez')).toBeTruthy();
    expect(screen.getByText('DJI Mavic 3 Pro')).toBeTruthy();
    expect(screen.getByText('SN-DJI-001')).toBeTruthy();

    expect(screen.getByText('#102')).toBeTruthy();
    expect(screen.getByText('Luis Martínez')).toBeTruthy();
    expect(screen.getByText('Autel EVO Lite+')).toBeTruthy();

    // Orden #103 sin equipo_detalle muestra fallback Equipo #12
    expect(screen.getByText('#103')).toBeTruthy();
    expect(screen.getByText('Equipo #12')).toBeTruthy();

    // Verifica títulos de tarjetas de indicadores
    expect(screen.getByText('Total de órdenes')).toBeTruthy();
    expect(screen.getByText('Recibidas')).toBeTruthy();
    expect(screen.getByText('En proceso')).toBeTruthy();
    expect(screen.getByText('Finalizadas y entregadas')).toBeTruthy();
  });

  test('muestra alerta de error cuando falla la consulta de órdenes', async () => {
    obtenerOrdenes.mockRejectedValue({
      response: { data: { detail: 'No autorizado para ver reparaciones.' } },
    });

    render(<AdminReparaciones />);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toBe('No autorizado para ver reparaciones.');
  });

  test('muestra estado vacío cuando no hay órdenes registradas', async () => {
    obtenerOrdenes.mockResolvedValue([]);

    render(<AdminReparaciones />);

    expect(await screen.findByText('No hay órdenes registradas')).toBeTruthy();
    expect(
      screen.getByText('Las solicitudes de reparación aparecerán aquí.')
    ).toBeTruthy();
  });

  test('filtra órdenes por búsqueda de texto y por select de estado', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);

    render(<AdminReparaciones />);
    await screen.findByText('#101');

    // Filtra por búsqueda (cliente o serie)
    fireEvent.change(screen.getByLabelText('Buscar órdenes'), {
      target: { value: 'Autel' },
    });
    expect(screen.getByText('Mostrando 1 de 3 órdenes.')).toBeTruthy();
    expect(screen.getByText('#102')).toBeTruthy();
    expect(screen.queryByText('#101')).toBeNull();

    // Limpia búsqueda y filtra por estado RECIBIDA
    fireEvent.change(screen.getByLabelText('Buscar órdenes'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByLabelText('Filtrar por estado'), {
      target: { value: 'RECIBIDA' },
    });
    expect(screen.getByText('Mostrando 1 de 3 órdenes.')).toBeTruthy();
    expect(screen.getByText('#101')).toBeTruthy();
    expect(screen.queryByText('#102')).toBeNull();

    // Búsqueda sin resultados muestra mensaje de coincidencias
    fireEvent.change(screen.getByLabelText('Buscar órdenes'), {
      target: { value: 'inexistente-xyz' },
    });
    expect(screen.getByText('No se encontraron coincidencias')).toBeTruthy();
    expect(screen.getByText('Modifica los filtros de búsqueda.')).toBeTruthy();
  });

  test('consulta y muestra el detalle de una orden, permite actualizar desde hijos y cerrar detalle', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);
    obtenerOrdenPorId.mockResolvedValue(ordenesMock[0]);

    render(<AdminReparaciones />);
    await screen.findByText('#101');

    const botonesDetalle = screen.getAllByRole('button', { name: /Ver detalle/i });
    fireEvent.click(botonesDetalle[0]);

    expect(await screen.findByText('Detalle de la orden #101')).toBeTruthy();
    expect(obtenerOrdenPorId).toHaveBeenCalledWith(101);
    expect(screen.getByText('Falla en estabilizador gimbal.')).toBeTruthy();
    expect(screen.getByText('Incluye control remoto.')).toBeTruthy();
    expect(screen.getByTestId('asignacion-tecnico')).toBeTruthy();
    expect(screen.getByTestId('cerrar-orden-servicio')).toBeTruthy();

    // Simula asignación de técnico desde el componente hijo y verifica actualización en pantalla
    fireEvent.click(screen.getByRole('button', { name: 'Simular asignación' }));
    await waitFor(() => {
      expect(screen.getAllByText('Carlos Mendoza').length).toBeGreaterThanOrEqual(1);
    });

    // Cierra la tarjeta de detalle
    fireEvent.click(screen.getByRole('button', { name: /Cerrar/i }));
    expect(screen.queryByText('Detalle de la orden #101')).toBeNull();
  });

  test('oculta AsignacionTecnico y CerrarOrdenServicio si el usuario no tiene permiso EDITAR_REPARACIONES', async () => {
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => false),
    });
    obtenerOrdenes.mockResolvedValue(ordenesMock);
    obtenerOrdenPorId.mockResolvedValue(ordenesMock[0]);

    render(<AdminReparaciones />);
    await screen.findByText('#101');

    fireEvent.click(screen.getAllByRole('button', { name: /Ver detalle/i })[0]);
    expect(await screen.findByText('Detalle de la orden #101')).toBeTruthy();

    expect(screen.queryByTestId('asignacion-tecnico')).toBeNull();
    expect(screen.queryByTestId('cerrar-orden-servicio')).toBeNull();
  });

  test('muestra error en detalle cuando obtenerOrdenPorId falla', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);
    obtenerOrdenPorId.mockRejectedValue({
      response: { data: { detail: 'Orden no encontrada.' } },
    });

    render(<AdminReparaciones />);
    await screen.findByText('#101');

    fireEvent.click(screen.getAllByRole('button', { name: /Ver detalle/i })[0]);

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toBe('Orden no encontrada.');
  });

  test('recarga el listado al pulsar el botón "Actualizar órdenes"', async () => {
    obtenerOrdenes.mockResolvedValue(ordenesMock);

    render(<AdminReparaciones />);
    await screen.findByText('#101');
    expect(obtenerOrdenes).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Actualizar órdenes/i }));

    await waitFor(() => {
      expect(obtenerOrdenes).toHaveBeenCalledTimes(2);
    });
  });
});