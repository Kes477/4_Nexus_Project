import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminInventario from './AdminInventario';
import usePermisosInventario from '../../hooks/usePermisosInventario';
import { listarInventarios, listarAlmacenes } from '../../api/inventarioService';

// Mock del hook de permisos de inventario (controla qué tabs y botones se ven)
vi.mock('../../hooks/usePermisosInventario', () => ({
  default: vi.fn(),
}));

// Mock del servicio de API para controlar las respuestas de inventarios y almacenes
vi.mock('../../api/inventarioService', () => ({
  listarInventarios: vi.fn(),
  listarAlmacenes: vi.fn(),
}));

// Mock del componente de gestión de drones para aislar el renderizado del tab
vi.mock('../../components/admin/inventario/GestionDrones', () => ({
  default: ({ puedeEditar }) => (
    <div data-testid="gestion-drones" data-editable={String(puedeEditar)}>
      GestionDrones
    </div>
  ),
}));

// Mock del modal de movimientos: expone tipo, inventario y botones para simular guardado
vi.mock('../../components/admin/inventario/MovimientoModal', () => ({
  default: ({ inventario, tipo, onClose, onGuardado }) => (
    <div data-testid="movimiento-modal" data-tipo={tipo} data-inv={String(inventario?.id)}>
      <button type="button" onClick={onGuardado}>Guardar Movimiento</button>
      <button type="button" onClick={onClose}>Cerrar Movimiento</button>
    </div>
  ),
}));

// Mock del Kardex: expone inventarioId y total para verificar cambios de tab
vi.mock('../../components/admin/inventario/Kardex', () => ({
  default: ({ inventarios, inventarioId }) => (
    <div
      data-testid="kardex"
      data-inventario-id={String(inventarioId)}
      data-total={inventarios.length}
    >
      Kardex
    </div>
  ),
}));

// Mock del modal de almacén: expone si edita o crea y botón de guardado
vi.mock('../../components/admin/inventario/AlmacenModal', () => ({
  default: ({ almacen, onClose, onGuardado }) => (
    <div data-testid="almacen-modal" data-editando={String(Boolean(almacen))}>
      <button type="button" onClick={onGuardado}>Guardar Almacén</button>
    </div>
  ),
}));

// Mock del modal de existencia: expone número de almacenes recibidos y botón de guardado
vi.mock('../../components/admin/inventario/ExistenciaModal', () => ({
  default: ({ almacenes, onClose, onGuardado }) => (
    <div data-testid="existencia-modal" data-almacenes={almacenes.length}>
      <button type="button" onClick={onGuardado}>Guardar Existencia</button>
    </div>
  ),
}));

// Mock de componentes UI compartidos (Button, Tabs, Badge, SearchBar, Select)
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, ...rest }) => (
    <button type="button" onClick={onClick} disabled={disabled} {...rest}>
      {children}
    </button>
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div>
      {tabs.map((label, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === activeTab}
          onClick={() => onChange(i)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
  Badge: ({ text, color }) => <span data-color={color}>{text}</span>,
  SearchBar: ({ placeholder, value, onChange }) => (
    <input placeholder={placeholder} value={value} onChange={onChange} />
  ),
  Select: ({ value, onChange, options }) => (
    <select value={value} onChange={onChange}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  ),
}));

// Conjunto de permisos con todo habilitado para la mayoría de los tests
const permisosFull = {
  consultarExistencias: true,
  consultarAlmacenes: true,
  consultarMovimientos: true,
  consultarDrones: true,
  registrarAlmacenes: true,
  registrarExistencias: true,
  editarAlmacenes: true,
  registrarEntradas: true,
  ajustarInventario: true,
  cambiarEstadoDrones: true,
};

// Inventarios mock: uno disponible (almacén activo) y otro agotado (almacén inactivo)
const inventariosMock = [
  {
    id: 1,
    producto: 'Cámara DJI',
    sku: 'CAM-001',
    almacen: 1,
    almacen_nombre: 'Central',
    ubicacion_pasillo: 'A-1',
    cantidad_disponible: 10,
    cantidad_reservada: 2,
    cantidad_total: 12,
  },
  {
    id: 2,
    producto: 'Batería',
    sku: 'BAT-002',
    almacen: 2,
    almacen_nombre: 'Norte',
    ubicacion_pasillo: 'B-3',
    cantidad_disponible: 0,
    cantidad_reservada: 0,
    cantidad_total: 0,
  },
];

// Almacenes mock: uno activo y otro inactivo para probar disabled en Entrada/Ajustar
const almacenesMock = [
  { id: 1, nombre: 'Central', direccion: 'Calle 1', activo: true },
  { id: 2, nombre: 'Norte', direccion: 'Calle 2', activo: false },
];

describe('AdminInventario', () => {
  beforeEach(() => {
    // Reinicia mocks y establece configuración por defecto antes de cada test
    usePermisosInventario.mockReset();
    listarInventarios.mockReset();
    listarAlmacenes.mockReset();

    usePermisosInventario.mockReturnValue({ ...permisosFull });
    listarInventarios.mockResolvedValue(inventariosMock);
    listarAlmacenes.mockResolvedValue(almacenesMock);
  });

  test('muestra el encabezado y los indicadores mientras carga', () => {
    // Fuerza un estado de carga infinita con promesas pendientes
    listarInventarios.mockReturnValue(new Promise(() => {}));
    listarAlmacenes.mockReturnValue(new Promise(() => {}));
    render(<AdminInventario />);

    // Encabezado y subtítulo visibles de inmediato
    expect(screen.getByText('Gestión de inventario')).toBeTruthy();
    expect(screen.getByText(/Administración de existencias y almacenes/i)).toBeTruthy();

    // Mientras carga, la tabla muestra el placeholder y el botón está deshabilitado
    expect(screen.getByText('Cargando inventario...')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Actualizar/i }).disabled).toBe(true);
  });

  test('renderiza la tabla de existencias con datos cargados', async () => {
    // Renderiza con respuestas exitosas del servicio
    render(<AdminInventario />);

    // Espera el renderizado de los productos en la tabla
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();
    expect(screen.getByText('Batería')).toBeTruthy();

    // Verifica encabezados principales de la tabla de existencias
    expect(screen.getByText('Producto')).toBeTruthy();
    expect(screen.getByText('SKU')).toBeTruthy();
    expect(screen.getByText('Ubicación')).toBeTruthy();
    expect(screen.getAllByText('Disponible').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Reservado')).toBeTruthy();

    // Verifica los datos únicos que no se repiten en otros lugares
    expect(screen.getByText('CAM-001')).toBeTruthy();
    expect(screen.getByText('BAT-002')).toBeTruthy();
    expect(screen.getByText('A-1')).toBeTruthy();
    expect(screen.getByText('B-3')).toBeTruthy();
  });

  test('muestra los indicadores con los totales calculados', async () => {
    // Renderiza con datos mock (2 inventarios y 1 almacén activo)
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Verifica los títulos de los cuatro indicadores disponibles
    expect(screen.getByText('Registros de inventario')).toBeTruthy();
    expect(screen.getByText('Unidades disponibles')).toBeTruthy();
    expect(screen.getByText('Unidades reservadas')).toBeTruthy();
    expect(screen.getByText('Almacenes activos')).toBeTruthy();

    // Suma de disponibles (10) es un valor único en el DOM
    expect(screen.getAllByText('10').length).toBeGreaterThanOrEqual(1);
  });

  test('muestra error 403 cuando el servicio rechaza por permisos', async () => {
    // Simula rechazo con response.status = 403 desde el servicio de inventarios
    listarInventarios.mockRejectedValue({ response: { status: 403 } });
    render(<AdminInventario />);

    // Espera el Alert con el mensaje específico de permisos
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/No tienes permiso para consultar inventario/i);

    // La tabla debe mostrar el placeholder de información no disponible
    expect(screen.getByText('Información no disponible.')).toBeTruthy();
  });

  test('muestra error genérico cuando el servicio falla por otro motivo', async () => {
    // Simula rechazo sin response.status (error de red o 500)
    listarInventarios.mockRejectedValue(new Error('boom'));
    render(<AdminInventario />);

    // Espera el Alert con el mensaje genérico
    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toMatch(/No fue posible cargar el inventario/i);
  });

  test('muestra estado vacío cuando no hay existencias', async () => {
    // Simula respuestas vacías para ambos servicios
    listarInventarios.mockResolvedValue([]);
    listarAlmacenes.mockResolvedValue([]);
    render(<AdminInventario />);

    // Verifica el row de vacío dentro de la tabla
    expect(await screen.findByText('No se encontraron existencias.')).toBeTruthy();
  });

  test('pagina múltiples respuestas usando el campo "next"', async () => {
    // Simula dos páginas consecutivas devueltas por el backend
    listarInventarios
      .mockResolvedValueOnce({
        results: [inventariosMock[0]],
        next: 'http://api/page=2',
      })
      .mockResolvedValueOnce({
        results: [inventariosMock[1]],
        next: null,
      });
    render(<AdminInventario />);

    // Ambas filas deben aparecer tras resolver ambas páginas
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();
    expect(screen.getByText('Batería')).toBeTruthy();

    // Verifica que se llamó dos veces (página 1 y página 2)
    expect(listarInventarios).toHaveBeenCalledTimes(2);
  });

  test('filtra por búsqueda y muestra estado vacío al no encontrar coincidencias', async () => {
    // Renderiza y espera datos iniciales
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Escribe en el buscador para filtrar por producto
    fireEvent.change(screen.getByPlaceholderText(/Buscar producto o SKU/i), {
      target: { value: 'Cámara' },
    });

    // Solo Cámara visible; Batería filtrada
    expect(screen.getByText('Cámara DJI')).toBeTruthy();
    expect(screen.queryByText('Batería')).toBeNull();

    // Escribe un término que no coincida con nada
    fireEvent.change(screen.getByPlaceholderText(/Buscar producto o SKU/i), {
      target: { value: 'zzz-inexistente' },
    });

    // Verifica el row de vacío
    expect(screen.getByText('No se encontraron existencias.')).toBeTruthy();
  });

  test('filtra por estado: agotados y disponibles', async () => {
    // Renderiza con datos cargados
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Selecciona "Agotados" en el segundo select (estado)
    const [_, selectEstado] = screen.getAllByRole('combobox');
    fireEvent.change(selectEstado, { target: { value: 'AGOTADO' } });

    // Solo el agotado (Batería) visible
    expect(screen.getByText('Batería')).toBeTruthy();
    expect(screen.queryByText('Cámara DJI')).toBeNull();

    // Selecciona "Disponibles"
    fireEvent.change(selectEstado, { target: { value: 'DISPONIBLE' } });

    // Solo el disponible (Cámara) visible
    expect(screen.getByText('Cámara DJI')).toBeTruthy();
    expect(screen.queryByText('Batería')).toBeNull();
  });

  test('filtra por almacén usando el select de almacenes', async () => {
    // Renderiza con datos cargados
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Selecciona el almacén "Central" (id 1)
    const [selectAlmacen] = screen.getAllByRole('combobox');
    fireEvent.change(selectAlmacen, { target: { value: '1' } });

    // Solo el ítem de Central (Cámara) visible
    expect(screen.getByText('Cámara DJI')).toBeTruthy();
    expect(screen.queryByText('Batería')).toBeNull();
  });

  test('deshabilita Entrada/Ajustar cuando el almacén del ítem está inactivo', async () => {
    // Renderiza con datos cargados
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Obtiene los botones Entrada por cada fila
    const entradas = screen.getAllByRole('button', { name: 'Entrada' });
    // Cámara (almacén activo) → habilitado; Batería (almacén inactivo) → deshabilitado
    expect(entradas[0].disabled).toBe(false);
    expect(entradas[1].disabled).toBe(true);

    // Mismo comportamiento esperado para el botón Ajustar
    const ajustar = screen.getAllByRole('button', { name: 'Ajustar' });
    expect(ajustar[0].disabled).toBe(false);
    expect(ajustar[1].disabled).toBe(true);
  });

  test('abre el modal de entrada al hacer clic en "Entrada"', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Abre el modal del primer ítem (tipo entrada)
    fireEvent.click(screen.getAllByRole('button', { name: 'Entrada' })[0]);

    // Verifica que el modal se montó con el tipo correcto
    const modal = screen.getByTestId('movimiento-modal');
    expect(modal.getAttribute('data-tipo')).toBe('entrada');
    expect(modal.getAttribute('data-inv')).toBe('1');
  });

  test('abre el modal de ajuste al hacer clic en "Ajustar"', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Abre el modal del primer ítem (tipo ajuste)
    fireEvent.click(screen.getAllByRole('button', { name: 'Ajustar' })[0]);

    // Verifica el tipo y el inventario asociados
    const modal = screen.getByTestId('movimiento-modal');
    expect(modal.getAttribute('data-tipo')).toBe('ajuste');
    expect(modal.getAttribute('data-inv')).toBe('1');
  });

  test('al guardar movimiento muestra mensaje y refresca el listado', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Abre el modal y guarda para disparar onGuardado
    fireEvent.click(screen.getAllByRole('button', { name: 'Entrada' })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Guardar Movimiento/i }));

    // Verifica el mensaje de éxito
    await waitFor(() => {
      expect(screen.getByText(/Movimiento registrado correctamente/i)).toBeTruthy();
    });
  });

  test('el botón "Historial" cambia a tab Movimientos y pasa el id al Kardex', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Hace clic en Historial del primer ítem
    fireEvent.click(screen.getAllByRole('button', { name: 'Historial' })[0]);

    // Verifica que el Kardex recibió el inventarioId correcto
    expect(screen.getByTestId('kardex').getAttribute('data-inventario-id')).toBe('1');
    // Botón para limpiar el filtro aparece cuando hay historialId
    expect(screen.getByRole('button', { name: /Ver todos los movimientos/i })).toBeTruthy();
  });

  test('"Ver todos los movimientos" limpia el inventarioId del Kardex', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Activa el filtro por id desde Historial
    fireEvent.click(screen.getAllByRole('button', { name: 'Historial' })[0]);
    expect(screen.getByTestId('kardex').getAttribute('data-inventario-id')).toBe('1');

    // Limpia el filtro con el botón superior
    fireEvent.click(screen.getByRole('button', { name: /Ver todos los movimientos/i }));
    expect(screen.getByTestId('kardex').getAttribute('data-inventario-id')).toBe('null');
  });

  test('renderiza el tab Almacenes con la tabla y el botón Editar', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Cambia al tab Almacenes
    fireEvent.click(screen.getByRole('button', { name: 'Almacenes' }));

    // Verifica columnas y filas del tab Almacenes
    expect(screen.getByText('Dirección')).toBeTruthy();
    expect(screen.getByText('Calle 1')).toBeTruthy();
    expect(screen.getByText('Calle 2')).toBeTruthy();

    // Botón Editar presente en cada fila (permiso habilitado)
    const editarBtns = screen.getAllByRole('button', { name: 'Editar' });
    expect(editarBtns.length).toBe(almacenesMock.length);
  });

  test('muestra estado vacío en el tab Almacenes cuando no hay registros', async () => {
    // Simula almacenes vacíos
    listarAlmacenes.mockResolvedValue([]);
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Cambia al tab Almacenes y verifica el mensaje de vacío
    fireEvent.click(screen.getByRole('button', { name: 'Almacenes' }));
    expect(screen.getByText('No hay almacenes registrados.')).toBeTruthy();
  });

  test('abre el modal de registro de almacén al hacer clic en "Registrar almacén"', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Cambia al tab Almacenes y abre el modal de registro
    fireEvent.click(screen.getByRole('button', { name: 'Almacenes' }));
    fireEvent.click(screen.getByRole('button', { name: /Registrar almacén/i }));

    // El modal debe estar en modo creación (editando = false)
    const modal = screen.getByTestId('almacen-modal');
    expect(modal.getAttribute('data-editando')).toBe('false');
  });

  test('abre el modal de edición al hacer clic en "Editar" de un almacén', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Cambia al tab Almacenes y edita el primer almacén
    fireEvent.click(screen.getByRole('button', { name: 'Almacenes' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);

    // El modal debe estar en modo edición (editando = true)
    const modal = screen.getByTestId('almacen-modal');
    expect(modal.getAttribute('data-editando')).toBe('true');
  });

  test('abre el modal de registro de existencia con los almacenes precargados', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Abre el modal de existencia desde el tab Existencias
    fireEvent.click(screen.getByRole('button', { name: /Registrar existencia/i }));

    // El modal debe recibir el array de almacenes (2 elementos)
    const modal = screen.getByTestId('existencia-modal');
    expect(modal.getAttribute('data-almacenes')).toBe('2');
  });

  test('al guardar existencia muestra mensaje de éxito y recarga el listado', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Abre el modal y guarda
    fireEvent.click(screen.getByRole('button', { name: /Registrar existencia/i }));
    fireEvent.click(screen.getByRole('button', { name: /Guardar Existencia/i }));

    // Verifica el mensaje de éxito mostrado por el componente
    await waitFor(() => {
      expect(screen.getByText(/Existencia registrada correctamente/i)).toBeTruthy();
    });
  });

  test('renderiza el tab Drones y pasa el permiso cambiarEstadoDrones', async () => {
    // Renderiza y espera datos
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // Cambia al tab Drones
    fireEvent.click(screen.getByRole('button', { name: 'Drones' }));

    // Verifica que GestionDrones se montó con puedeEditar=true
    const drones = screen.getByTestId('gestion-drones');
    expect(drones.getAttribute('data-editable')).toBe('true');
  });

  test('oculta tabs y botones según los permisos del usuario', async () => {
    // Usuario con solo permiso de consultar existencias
    usePermisosInventario.mockReturnValue({
      ...permisosFull,
      consultarAlmacenes: false,
      consultarMovimientos: false,
      consultarDrones: false,
      registrarExistencias: false,
    });
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();

    // El tab Existencias debe existir; los demás no
    expect(screen.getByRole('button', { name: 'Existencias' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Almacenes' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Movimientos' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Drones' })).toBeNull();

    // El botón "Registrar existencia" no debe mostrarse sin permiso
    expect(screen.queryByRole('button', { name: /Registrar existencia/i })).toBeNull();
  });

  test('el botón Actualizar dispara una nueva carga del listado', async () => {
    // Renderiza y espera la primera carga
    render(<AdminInventario />);
    expect(await screen.findByText('Cámara DJI')).toBeTruthy();
    expect(listarInventarios).toHaveBeenCalledTimes(1);

    // Hace clic en Actualizar
    fireEvent.click(screen.getByRole('button', { name: /Actualizar/i }));

    // Espera la segunda llamada al servicio de inventarios
    await waitFor(() => {
      expect(listarInventarios).toHaveBeenCalledTimes(2);
    });
  });
});