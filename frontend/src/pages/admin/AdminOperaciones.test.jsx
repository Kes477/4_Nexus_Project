import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminOperaciones from './AdminOperaciones';

// Mock de componentes UI compartidos para aislar el renderizado del componente
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, ...rest }) => (
    <button type="button" onClick={onClick} disabled={disabled} {...rest}>{children}</button>
  ),
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div data-testid="tabs">
      {tabs.map((t, i) => (
        <button key={i} type="button" data-active={i === activeTab} onClick={() => onChange(i)}>{t}</button>
      ))}
    </div>
  ),
  Input: ({ value, onChange, ...rest }) => (
    <input value={value ?? ''} onChange={onChange} {...rest} />
  ),
  Toggle: ({ checked, onChange, disabled }) => (
    <input type="checkbox" data-testid="toggle" checked={!!checked} onChange={onChange} disabled={disabled} />
  ),
}));

// Mock de cards para exponer props clave (id, nombre, precio) al DOM
vi.mock('../../components/domain/Card', () => ({
  ServiceCard: ({ service, onSuscribir, buttonLabel }) => (
    <div data-testid={`service-card-${service.id}`}>
      <span>{service.title}</span>
      <span>{service.price}</span>
      <button type="button" onClick={onSuscribir}>{buttonLabel}</button>
    </div>
  ),
  ProductCard: ({ product, onCotizar, buttonLabel }) => (
    <div data-testid={`product-card-${product.id}`}>
      <span>{product.name}</span>
      <span>{product.price}</span>
      <button type="button" onClick={onCotizar}>{buttonLabel}</button>
    </div>
  ),
}));

// Catálogo base reutilizable: 1 artículo, 1 suscripción, 1 servicio
const mockProductos = [
  {
    id: 1, nombre: 'Dron DJI Agras', tipo_producto: 'ARTICULO', categoria: 1,
    activo: true, es_destacado: false, mostrar_en_landing: false,
    articulo: { marca: 'DJI', modelo: 'Agras T40' },
    variantes: [{ id: 1, sku: 'SKU-1', precio: 5000, atributos: [] }],
    imagenes: [], especificaciones: [],
  },
  {
    id: 2, nombre: 'Plan Premium', tipo_producto: 'SUSCRIPCION', categoria: 2,
    activo: true, es_destacado: true, mostrar_en_landing: true,
    variantes: [{ id: 2, sku: 'SKU-2', precio: 1200, atributos: [] }],
    imagenes: [], especificaciones: [],
    suscripcion: { periodo_facturacion_dias: 30 },
  },
  {
    id: 3, nombre: 'Servicio Fumigación', tipo_producto: 'SERVICIO', categoria: 3,
    activo: false, es_destacado: false, mostrar_en_landing: false,
    variantes: [{ id: 3, sku: 'SKU-3', precio: 800, atributos: [] }],
    imagenes: [], especificaciones: [],
  },
];

// Categorías disponibles para los filtros y el modal
const mockCategorias = [
  { id: 1, nombre: 'Drones' },
  { id: 2, nombre: 'Planes' },
  { id: 3, nombre: 'Servicios' },
];

// Mock inteligente de fetch que distingue por URL/método
const setupFetchMock = ({ productos = mockProductos, categorias = mockCategorias } = {}) => {
  let productosState = [...productos];
  const calls = [];

  global.fetch = vi.fn((url, opts = {}) => {
    const urlStr = String(url);
    const method = opts.method || 'GET';
    calls.push({ url: urlStr, method, body: opts.body });

    if (urlStr.includes('/subir_imagen/')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ url_imagen: 'https://x.com/a.jpg' }) });
    }
    if (urlStr.includes('/catalogo/admin/productos/') && !/\/productos\/\d+\//.test(urlStr) && method === 'GET') {
      return Promise.resolve({ ok: true, json: () => Promise.resolve(productosState) });
    }
    if (urlStr.includes('/catalogo/admin/categorias/')) {
      return Promise.resolve({ ok: true, json: () => Promise.resolve(categorias) });
    }
    if (/\/productos\/\d+\//.test(urlStr) && method === 'DELETE') {
      const id = Number(urlStr.match(/\/productos\/(\d+)\//)[1]);
      productosState = productosState.filter(p => p.id !== id);
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    }
    if (/\/productos\/\d+\//.test(urlStr) && method === 'PATCH') {
      const id = Number(urlStr.match(/\/productos\/(\d+)\//)[1]);
      const cambios = JSON.parse(opts.body || '{}');
      productosState = productosState.map(p => (p.id === id ? { ...p, ...cambios } : p));
      return Promise.resolve({ ok: true, json: () => Promise.resolve(productosState.find(p => p.id === id)) });
    }
    if (/\/productos\/\d+\//.test(urlStr) && method === 'PUT') {
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ id: 1 }) });
    }
    if (urlStr.includes('/catalogo/admin/productos/') && method === 'POST') {
      const nuevo = { id: 999, ...JSON.parse(opts.body || '{}') };
      productosState = [...productosState, nuevo];
      return Promise.resolve({ ok: true, json: () => Promise.resolve(nuevo) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
  });

  return { calls, getProductos: () => productosState };
};

// Configura spies ambientales y espera a que el fetch inicial termine
const renderAdmin = async () => {
  render(<AdminOperaciones />);
  await waitFor(() => expect(screen.queryByText(/Cargando productos/)).toBeNull());
};

describe('AdminOperaciones', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(Storage.prototype, 'getItem').mockReturnValue('fake-token');
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue() },
      configurable: true,
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    HTMLFormElement.prototype.reportValidity = vi.fn().mockReturnValue(true);
  });

  // ── Renderizado y carga inicial ────────────────────────────────
  test('muestra estado de carga antes de resolver los fetch', async () => {
    global.fetch = vi.fn(() => new Promise(() => {}));
    render(<AdminOperaciones />);
    expect(screen.getByText(/Cargando productos del catálogo/)).toBeTruthy();
  });

  test('dispara los dos fetch iniciales (productos y categorías)', async () => {
    const { calls } = setupFetchMock();
    await renderAdmin();
    const getCalls = calls.filter(c => c.method === 'GET');
    expect(getCalls.some(c => c.url.includes('/catalogo/admin/productos/'))).toBe(true);
    expect(getCalls.some(c => c.url.includes('/catalogo/admin/categorias/'))).toBe(true);
  });

  test('renderiza el encabezado principal de la página', async () => {
    setupFetchMock();
    await renderAdmin();
    expect(screen.getByText('Gestión de Productos')).toBeTruthy();
    expect(screen.getByText(/Administra artículos, suscripciones/)).toBeTruthy();
  });

  // ── Filtros por pestañas, búsqueda y estado ────────────────────
  test('muestra solo artículos en la pestaña por defecto', async () => {
    setupFetchMock();
    await renderAdmin();
    expect(screen.getByTestId('product-card-1')).toBeTruthy();
    expect(screen.queryByTestId('service-card-2')).toBeNull();
    expect(screen.queryByTestId('product-card-3')).toBeNull();
  });

  test('al pulsar Suscripciones solo se muestran suscripciones', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: 'Suscripciones' }));
    await waitFor(() => {
      expect(screen.getByTestId('service-card-2')).toBeTruthy();
      expect(screen.queryByTestId('product-card-1')).toBeNull();
    });
  });

  test('al pulsar Servicios solo se muestran servicios', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: 'Servicios' }));
    await waitFor(() => {
      expect(screen.getByTestId('product-card-3')).toBeTruthy();
      expect(screen.queryByTestId('product-card-1')).toBeNull();
    });
  });

  test('la búsqueda filtra por nombre/marca/SKU', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.change(screen.getByPlaceholderText(/Buscar por nombre/), { target: { value: 'DJI' } });
    await waitFor(() => {
      expect(screen.getByTestId('product-card-1')).toBeTruthy();
      expect(screen.queryByTestId('service-card-2')).toBeNull();
    });
  });

  test('muestra mensaje cuando no hay resultados', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.change(screen.getByPlaceholderText(/Buscar por nombre/), { target: { value: 'zzz' } });
    await waitFor(() => expect(screen.getByText(/No se encontraron productos/)).toBeTruthy());
  });

  // ── Modal: apertura, edición y cierre ─────────────────────────
  test('abre el modal de creación al pulsar Nuevo Producto', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    expect(screen.getByText('Crear Nuevo Producto')).toBeTruthy();
    expect(screen.getByText('Nombre del Producto *')).toBeTruthy();
  });

  test('abre el modal en modo edición con datos precargados', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getAllByRole('button', { name: 'Editar' })[0]);
    await waitFor(() => expect(screen.getByText(/Editar Producto: Dron DJI Agras/)).toBeTruthy());
  });

  test('cierra el modal al pulsar Cancelar', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByText('Crear Nuevo Producto')).toBeNull();
  });

  // ── Validaciones del formulario ───────────────────────────────
  test('muestra error si intenta guardar sin nombre', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    await waitFor(() => expect(screen.getByText(/El nombre del producto es obligatorio/)).toBeTruthy());
  });

  test('muestra error si intenta guardar sin categoría', async () => {
    setupFetchMock({ categorias: [] });
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    const nombreInput = screen.getAllByRole('textbox').find(el => el.required);
    fireEvent.change(nombreInput, { target: { value: 'Dron X' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    await waitFor(() => expect(screen.getByText(/Debes seleccionar una categoría/)).toBeTruthy());
  });

  // ── Crear producto (POST) y mensaje de éxito ──────────────────
  test('crea un producto con POST y muestra mensaje de éxito', async () => {
    const { calls } = setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    const nombreInput = screen.getAllByRole('textbox').find(el => el.required);
    fireEvent.change(nombreInput, { target: { value: 'Dron Nuevo' } });
    const selects = screen.getAllByRole('combobox').slice(2);
    fireEvent.change(selects[0], { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    await waitFor(() => {
      const post = calls.find(c => c.method === 'POST');
      expect(post).toBeTruthy();
      expect(JSON.parse(post.body)).toMatchObject({ nombre: 'Dron Nuevo', categoria: 1 });
      expect(screen.getByText(/Producto creado con éxito/)).toBeTruthy();
    });
  });

  // ── Toggles rápidos (PATCH) y delete ──────────────────────────
  test('PATCH al cambiar el toggle de activo', async () => {
    const { calls } = setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getAllByTestId('toggle')[0]);
    await waitFor(() => {
      const patch = calls.find(c => c.method === 'PATCH');
      expect(patch).toBeTruthy();
      expect(patch.url).toContain('/productos/1/');
      expect(JSON.parse(patch.body)).toEqual({ activo: false });
    });
  });

  test('PATCH al cambiar el toggle de destacado', async () => {
    const { calls } = setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getAllByTitle('Destacado')[0]);
    await waitFor(() => {
      const patch = calls.find(c => c.method === 'PATCH');
      expect(patch).toBeTruthy();
      expect(JSON.parse(patch.body)).toEqual({ es_destacado: true });
    });
  });

  test('elimina producto tras confirmar el diálogo', async () => {
    const { calls } = setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getAllByTitle('Eliminar producto')[0]);
    await waitFor(() => {
      const del = calls.find(c => c.method === 'DELETE');
      expect(del).toBeTruthy();
      expect(del.url).toContain('/productos/1/');
      expect(screen.getByText(/Producto eliminado correctamente/)).toBeTruthy();
    });
  });

  test('no elimina si el usuario cancela la confirmación', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { calls } = setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getAllByTitle('Eliminar producto')[0]);
    await new Promise(r => setTimeout(r, 50));
    expect(calls.find(c => c.method === 'DELETE')).toBeFalsy();
  });

  // ── Pestañas del modal y secciones dinámicas ──────────────────
  test('navega entre las pestañas internas del modal', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Detalles Técnicos' }));
    expect(screen.getByText('Marca')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Variantes y Precios' }));
    expect(screen.getByText(/Variantes y Precios \(SKU\)/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Especificaciones' }));
    expect(screen.getByText(/Especificaciones Técnicas/)).toBeTruthy();
  });

  test('cambia el contenido de Detalles según el tipo de producto', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Detalles Técnicos' }));
    expect(screen.getByText('Marca')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'General' }));
    const tipoSelect = screen.getAllByRole('combobox').slice(2)[1];
    fireEvent.change(tipoSelect, { target: { value: 'SUSCRIPCION' } });
    fireEvent.click(screen.getByRole('button', { name: 'Detalles Técnicos' }));
    expect(screen.queryByText('Marca')).toBeNull();
    expect(screen.getByText('Periodo de Facturación *')).toBeTruthy();
  });

  test('agrega una nueva variante en la pestaña correspondiente', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Variantes y Precios' }));
    const antes = screen.getAllByRole('textbox').length;
    fireEvent.click(screen.getByRole('button', { name: /Agregar Variante/ }));
    const despues = screen.getAllByRole('textbox').length;
    expect(despues).toBe(antes + 1);
  });

  // ── Portapapeles, error de API y mensajes ─────────────────────
  test('copia el nombre al portapapeles al pulsar el botón', async () => {
    setupFetchMock();
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    const nombreInput = screen.getAllByRole('textbox').find(el => el.required);
    fireEvent.change(nombreInput, { target: { value: 'Producto Copiable' } });
    fireEvent.click(screen.getByTitle('Copiar nombre'));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith('Producto Copiable'));
  });

  test('muestra error de API cuando POST falla', async () => {
    global.fetch = vi.fn((url, opts = {}) => {
      const urlStr = String(url);
      if (urlStr.includes('/categorias/')) return Promise.resolve({ ok: true, json: () => Promise.resolve(mockCategorias) });
      if (urlStr.includes('/productos/') && (!opts.method || opts.method === 'GET')) return Promise.resolve({ ok: true, json: () => Promise.resolve(mockProductos) });
      if (opts.method === 'POST') return Promise.resolve({ ok: false, json: () => Promise.resolve({ nombre: ['Requerido'] }) });
      return Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
    });
    await renderAdmin();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/ }));
    const nombreInput = screen.getAllByRole('textbox').find(el => el.required);
    fireEvent.change(nombreInput, { target: { value: 'X' } });
    fireEvent.change(screen.getAllByRole('combobox').slice(2)[0], { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    await waitFor(() => expect(screen.getByText(/nombre: Requerido/)).toBeTruthy());
  });
});