import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PilotoMisiones from './PilotoMisiones';
import { getMisiones, cambiarEstadoMision } from '../../api/pilotoService';
import { obtenerDirecciones } from '../../api/direccionService';

// Simula useSearchParams de react-router-dom para controlar query params
vi.mock('react-router-dom', () => ({
  useSearchParams: () => [new URLSearchParams()],
}));

// Simula el servicio de misiones del piloto
vi.mock('../../api/pilotoService', () => ({
  getMisiones: vi.fn(),
  cambiarEstadoMision: vi.fn(),
}));

// Simula el servicio de direcciones guardadas
vi.mock('../../api/direccionService', () => ({
  obtenerDirecciones: vi.fn(),
}));

// Simula componentes UI compartidos para aislar el flujo del componente
vi.mock('../../components/ui', () => ({
  Loader: ({ text }) => <div>{text}</div>,
  Alert: ({ title, message, onClose }) => (
    <div role="alert">
      <strong>{title}</strong>: {message}
      {onClose && (
        <button type="button" onClick={onClose}>
          Cerrar alerta
        </button>
      )}
    </div>
  ),
  Badge: ({ text }) => <span>{text}</span>,
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Input: ({ value, onChange, placeholder, type = 'text', required }) => (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
    />
  ),
  Select: ({ options, value, onChange, style }) => (
    <select value={value} onChange={onChange} style={style}>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
  SearchBar: ({ value, onChange, placeholder }) => (
    <input
      type="text"
      value={value}
      onChange={onChange}
      placeholder={placeholder}
    />
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div>
      {tabs.map((label, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={index === activeTab}
          onClick={() => onChange(index)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));

// Simula MisionCard para verificar acciones de estado y renderizado de misiones
vi.mock('../../components/domain/MisionCard', () => ({
  MisionCard: ({ mision, onStatusChange, onDismiss }) => (
    <div data-testid={`mision-${mision.id}`}>
      <span>{mision.identificador || `Misión ${mision.id}`}</span>
      <span>{mision.cliente_nombre || 'Sin cliente'}</span>
      <span>{mision.estado}</span>
      {onStatusChange && (
        <button
          type="button"
          onClick={() => onStatusChange(mision.id, 'COMPLETADA')}
        >
          Completar {mision.id}
        </button>
      )}
      {onDismiss && (
        <button type="button" onClick={() => onDismiss(mision.id)}>
          Ocultar {mision.id}
        </button>
      )}
    </div>
  ),
}));

// Datos de prueba con misiones personales y de terceros en distintos estados
const misionesPersonalMock = [
  {
    id: 1,
    identificador: 'MIS-0001',
    tipo_mision: 'PERSONAL',
    categoria: 'fotografia',
    estado: 'PENDIENTE',
    cliente_nombre: 'Uso Personal',
  },
  {
    id: 2,
    identificador: 'MIS-0002',
    tipo_mision: 'PERSONAL',
    categoria: 'monitoreo',
    estado: 'COMPLETADA',
    cliente_nombre: 'Uso Personal',
  },
];

const misionesTercerosMock = [
  {
    id: 3,
    identificador: 'MIS-0003',
    tipo_mision: 'TERCEROS',
    categoria: 'fumigacion',
    estado: 'ACEPTADA',
    cliente_nombre: 'Finca El Roble',
  },
];

describe('PilotoMisiones', () => {
  beforeEach(() => {
    // Limpia mocks y almacenamiento local antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
    obtenerDirecciones.mockResolvedValue([]);
  });

  test('muestra misiones activas, oculta completadas antiguas y filtra por pestaña', async () => {
    // Simula misiones personales y de terceros
    getMisiones.mockImplementation(async (tipo) =>
      tipo === 'PERSONAL' ? misionesPersonalMock : misionesTercerosMock
    );

    render(<PilotoMisiones />);

    // Verifica misión pendiente visible y misión completada previa oculta
    expect(await screen.findByText('MIS-0001')).toBeTruthy();
    expect(screen.queryByText('MIS-0002')).toBeNull();

    // Cambia a la pestaña de Servicios a Terceros y verifica su misión
    fireEvent.click(screen.getByRole('button', { name: 'Servicios a Terceros' }));
    expect(await screen.findByText('MIS-0003')).toBeTruthy();
    expect(screen.queryByText('MIS-0001')).toBeNull();
  });

  test('cambia el estado de una misión y permite ocultarla tras completarla', async () => {
    // Simula recarga posterior al cambio de estado
    getMisiones
      .mockResolvedValueOnce(misionesPersonalMock)
      .mockResolvedValueOnce(misionesTercerosMock)
      .mockResolvedValueOnce([
        { ...misionesPersonalMock[0], estado: 'COMPLETADA' },
        misionesPersonalMock[1],
      ])
      .mockResolvedValueOnce(misionesTercerosMock);

    cambiarEstadoMision.mockResolvedValue({});

    render(<PilotoMisiones />);
    await screen.findByText('MIS-0001');

    // Marca la misión 1 como completada y verifica que siga visible por ser reciente
    fireEvent.click(screen.getByRole('button', { name: 'Completar 1' }));
    expect(await screen.findByText('COMPLETADA')).toBeTruthy();

    // Oculta la misión recién terminada usando onDismiss
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar 1' }));
    await waitFor(() => {
      expect(screen.queryByText('MIS-0001')).toBeNull();
    });
  });

  test('crea una nueva misión personal desde el modal y actualiza la lista', async () => {
    // Simula listado inicial y recarga tras crear la misión
    getMisiones
      .mockResolvedValueOnce(misionesPersonalMock)
      .mockResolvedValueOnce(misionesTercerosMock)
      .mockResolvedValueOnce([
        ...misionesPersonalMock,
        {
          id: 9,
          identificador: 'MIS-0009',
          tipo_mision: 'PERSONAL',
          categoria: 'fotografia',
          estado: 'PENDIENTE',
          cliente_nombre: 'Uso Personal',
        },
      ])
      .mockResolvedValueOnce(misionesTercerosMock);

    // Simula respuesta POST exitosa al crear misión
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ id: 9 }),
    });

    render(<PilotoMisiones />);
    await screen.findByText('MIS-0001');

    // Abre el modal de creación de misión personal
    fireEvent.click(screen.getByRole('button', { name: /Nueva Misión/i }));
    expect(
      screen.getByRole('dialog', { name: 'Crear Misión Personal' })
    ).toBeTruthy();

    // Completa fecha, ubicación, dron y descripción del formulario
    const fechaInput = document.querySelector('input[type="date"]');
    fireEvent.change(fechaInput, { target: { value: '2026-12-05' } });
    fireEvent.change(screen.getByPlaceholderText('Ej. Lago de Yojoa'), {
      target: { value: 'Valle de Ángeles' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej. DJI Mavic 3'), {
      target: { value: 'DJI Mavic 3' },
    });
    fireEvent.change(
      screen.getByPlaceholderText('Detalles de la misión...'),
      { target: { value: 'Vuelo de prueba' } }
    );

    // Envía el formulario y comprueba que aparezca la nueva misión
    fireEvent.click(screen.getByRole('button', { name: 'Crear Misión' }));

    expect(await screen.findByText('MIS-0009')).toBeTruthy();
  });
});