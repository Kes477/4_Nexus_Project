import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPrecios from './AdminPrecios';
import { useSesion } from '../../hooks/useSesion';

// Simula el hook de sesión para evitar que useSesion() retorne null en CI
vi.mock('../../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula permisos de catálogo usados en AdminPrecios
vi.mock('../../config/permisos', () => ({
  PERMISOS: {
    CONSULTAR_PRODUCTOS: 'CONSULTAR_PRODUCTOS',
    CREAR_PRODUCTOS: 'CREAR_PRODUCTOS',
    EDITAR_PRODUCTOS: 'EDITAR_PRODUCTOS',
    ELIMINAR_PRODUCTOS: 'ELIMINAR_PRODUCTOS',
  },
}));

// Simula componentes UI compartidos para aislar la vista tabular y el modal
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, type = 'button', ...rest }) => (
    <button type={type} onClick={onClick} disabled={disabled} {...rest}>
      {children}
    </button>
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div data-testid="tabs">
      {tabs.map((label, idx) => (
        <button
          key={idx}
          type="button"
          data-active={idx === activeTab}
          onClick={() => onChange(idx)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
  Input: ({ value, onChange, type = 'text', required, ...rest }) => (
    <input
      type={type}
      value={value ?? ''}
      onChange={onChange}
      required={required}
      {...rest}
    />
  ),
  Toggle: ({ checked, onChange, disabled }) => (
    <input
      type="checkbox"
      data-testid="toggle"
      checked={!!checked}
      onChange={onChange}
      disabled={disabled}
    />
  ),
}));

const productosMock = [
  {
    id: 1,
    nombre: 'Dron Agras T40',
    descripcion: 'Dron agrícola de carga',
    tipo_producto: 'ARTICULO',
    categoria: 10,
    categoria_nombre: 'Drones',
    activo: true,
    es_destacado: false,
    mostrar_en_landing: true,
    orden_landing: 1,
    articulo: {
      marca: 'DJI',
      modelo: 'Agras T40',
      peso_kg: 42,
      dimensiones: '2800x2685x820 mm',
      tiempo_vuelo_max_min: 18,
      alcance_max_km: 7,
    },
    variantes: [
      { id: 101, sku: 'SKU-AGRAS-1', precio: 185000, atributos: [] },
      { id: 102, sku: 'SKU-AGRAS-2', precio: 210000, atributos: [] },
    ],
    especificaciones: [],
  },
  {
    id: 2,
    nombre: 'Plan Cuidado Mensual',
    descripcion: 'Soporte y mantenimiento periódico',
    tipo_producto: 'SUSCRIPCION',
    categoria: 20,
    categoria_nombre: 'Planes',
    activo: true,
    es_destacado: true,
    mostrar_en_landing: false,
    orden_landing: 0,
    suscripcion: {
      periodo_facturacion_dias: 30,
      cantidad_mantenimientos_incluidos: 1,
      nivel_cobertura: 'Estándar',
      renovacion_automatica: true,
    },
    variantes: [{ id: 201, sku: 'PLAN-M30', precio: 4500, atributos: [] }],
    especificaciones: [],
  },
  {
    id: 3,
    nombre: 'Fumigación de Precisión',
    descripcion: 'Servicio por hectárea',
    tipo_producto: 'SERVICIO',
    categoria: 30,
    categoria_nombre: 'Servicios',
    activo: false,
    es_destacado: false,
    mostrar_en_landing: false,
    orden_landing: 0,
    variantes: [{ id: 301, sku: 'SRV-FUM', precio: 1200, atributos: [] }],
    especificaciones: [],
  },
];

const categoriasMock = [
  { id: 10, nombre: 'Drones' },
  { id: 20, nombre: 'Planes' },
  { id: 30, nombre: 'Servicios' },
];

function setupFetchMock({
  productos = productosMock,
  categorias = categoriasMock,
} = {}) {
  let estadoProductos = [...productos];
  const llamadas = [];

  globalThis.fetch = vi.fn(async (url, opts = {}) => {
    const urlStr = String(url);
    const method = opts.method || 'GET';
    llamadas.push({ url: urlStr, method, body: opts.body });

    if (
      urlStr.includes('/catalogo/admin/productos/') &&
      !/\/productos\/\d+\//.test(urlStr) &&
      method === 'GET'
    ) {
      return { ok: true, json: async () => estadoProductos };
    }

    if (urlStr.includes('/catalogo/admin/categorias/') && method === 'GET') {
      return { ok: true, json: async () => categorias };
    }

    if (/\/productos\/\d+\//.test(urlStr) && method === 'PATCH') {
      const id = Number(urlStr.match(/\/productos\/(\d+)\//)[1]);
      const cambios = JSON.parse(opts.body || '{}');
      estadoProductos = estadoProductos.map((p) =>
        p.id === id ? { ...p, ...cambios } : p
      );
      const actualizado = estadoProductos.find((p) => p.id === id);
      return { ok: true, json: async () => actualizado };
    }

    if (/\/productos\/\d+\//.test(urlStr) && method === 'DELETE') {
      const id = Number(urlStr.match(/\/productos\/(\d+)\//)[1]);
      estadoProductos = estadoProductos.filter((p) => p.id !== id);
      return { ok: true, json: async () => ({}) };
    }

    if (urlStr.includes('/catalogo/admin/productos/') && method === 'POST') {
      const cuerpo = JSON.parse(opts.body || '{}');
      const creado = {
        id: 99,
        categoria_nombre: 'Drones',
        ...cuerpo,
      };
      estadoProductos = [...estadoProductos, creado];
      return { ok: true, json: async () => creado };
    }

    return { ok: true, json: async () => ({}) };
  });

  return { llamadas };
}

describe('AdminPrecios', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useSesion.mockReturnValue({
      tienePermiso: vi.fn(() => true),
    });
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    HTMLFormElement.prototype.reportValidity = vi.fn(() => true);
  });

  test('filtra por pestañas (Artículos, Suscripciones, Servicios) y busca por texto', async () => {
    setupFetchMock();
    render(<AdminPrecios />);

    expect(screen.getByText('Cargando productos del catálogo...')).toBeTruthy();

    // Por defecto muestra Artículos
    expect(await screen.findByText('Dron Agras T40')).toBeTruthy();
    expect(screen.queryByText('Plan Cuidado Mensual')).toBeNull();
    expect(screen.queryByText('Fumigación de Precisión')).toBeNull();

    // Cambia a Suscripciones
    fireEvent.click(screen.getByRole('button', { name: 'Suscripciones' }));
    expect(await screen.findByText('Plan Cuidado Mensual')).toBeTruthy();
    expect(screen.queryByText('Dron Agras T40')).toBeNull();

    // Cambia a Servicios
    fireEvent.click(screen.getByRole('button', { name: 'Servicios' }));
    expect(await screen.findByText('Fumigación de Precisión')).toBeTruthy();
    expect(screen.queryByText('Plan Cuidado Mensual')).toBeNull();

    // Vuelve a Artículos y filtra por texto
    fireEvent.click(screen.getByRole('button', { name: 'Artículos' }));
    await screen.findByText('Dron Agras T40');

    fireEvent.change(
      screen.getByPlaceholderText('Buscar por nombre, marca, SKU...'),
      { target: { value: 'no-existe-123' } }
    );
    expect(
      await screen.findByText(
        'No se encontraron productos con los filtros seleccionados.'
      )
    ).toBeTruthy();
  });

  test('ejecuta toggle rápido de destacado y elimina un producto tras confirmar', async () => {
    const { llamadas } = setupFetchMock();
    render(<AdminPrecios />);

    await screen.findByText('Dron Agras T40');

    // Toggle destacado en el primer artículo
    const botonesDestacado = screen.getAllByTitle('Destacado');
    fireEvent.click(botonesDestacado[0]);

    await waitFor(() => {
      const patchCall = llamadas.find((l) => l.method === 'PATCH');
      expect(patchCall).toBeTruthy();
      expect(patchCall.url).toContain('/productos/1/');
      expect(JSON.parse(patchCall.body)).toEqual({ es_destacado: true });
    });

    // Elimina el producto tras confirmar
    const botonesEliminar = screen.getAllByTitle('Eliminar producto');
    fireEvent.click(botonesEliminar[0]);

    await waitFor(() => {
      const deleteCall = llamadas.find((l) => l.method === 'DELETE');
      expect(deleteCall).toBeTruthy();
      expect(deleteCall.url).toContain('/productos/1/');
    });

    expect(
      await screen.findByText('Producto eliminado correctamente.')
    ).toBeTruthy();
  });

  test('abre el modal de nuevo producto, valida nombre obligatorio y crea un producto', async () => {
    const { llamadas } = setupFetchMock();
    render(<AdminPrecios />);

    await screen.findByText('Dron Agras T40');

    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));
    expect(screen.getByText('Crear Nuevo Producto')).toBeTruthy();

    // Intenta guardar sin nombre
    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    expect(
      await screen.findByText('El nombre del producto es obligatorio.')
    ).toBeTruthy();

    // Llena nombre y crea el producto
    const inputNombre = screen.getAllByRole('textbox').find((el) => el.required);
    fireEvent.change(inputNombre, { target: { value: 'Dron Matrice 350' } });

    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));

    await waitFor(() => {
      const postCall = llamadas.find((l) => l.method === 'POST');
      expect(postCall).toBeTruthy();
      expect(JSON.parse(postCall.body)).toMatchObject({
        nombre: 'Dron Matrice 350',
        categoria: 10,
        tipo_producto: 'ARTICULO',
      });
    });

    expect(
      await screen.findByText('Producto creado con éxito.')
    ).toBeTruthy();
  });
});