import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPrecios from './AdminPrecios';

// Simula componentes UI compartidos para aislar la vista tabular y el modal de precios
vi.mock('../../components/ui', () => ({
  Tabs: ({ tabs, activeTab, onChange }) => (
    <div role="tablist">
      {tabs.map((label, idx) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={idx === activeTab}
          onClick={() => onChange(idx)}
        >
          {label}
        </button>
      ))}
    </div>
  ),
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Input: ({ value, onChange, placeholder, type = 'text', required, min, step }) => (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      min={min}
      step={step}
    />
  ),
  Toggle: ({ checked, onChange, disabled }) => (
    <input
      type="checkbox"
      checked={Boolean(checked)}
      disabled={disabled}
      onChange={(e) => onChange && onChange(e)}
    />
  ),
}));

// Datos simulados de categorías y productos (artículo, suscripción y servicio)
const categoriasMock = [
  { id: 1, nombre: 'Drones' },
  { id: 2, nombre: 'Planes Operativos' },
  { id: 3, nombre: 'Operaciones Aéreas' },
];

const productosMock = [
  {
    id: 10,
    nombre: 'DJI Mavic 3 Pro',
    descripcion: 'Dron profesional con cámara Hasselblad.',
    tipo_producto: 'ARTICULO',
    categoria: 1,
    categoria_nombre: 'Drones',
    activo: true,
    es_destacado: false,
    mostrar_en_landing: true,
    orden_landing: 1,
    articulo: {
      marca: 'DJI',
      modelo: 'Mavic 3 Pro',
      peso_kg: 0.958,
      dimensiones: '347.5 × 290.8 × 107.7 mm',
      tiempo_vuelo_max_min: 43,
      alcance_max_km: 15,
    },
    variantes: [{ id: 100, sku: 'DJI-M3P-01', precio: 45000, atributos: [] }],
    especificaciones: [{ clave_espec: 'Sensor', valor_espec: 'CMOS 4/3' }],
  },
  {
    id: 11,
    nombre: 'Plan Mensual Flota',
    descripcion: 'Soporte continuo y mantenimientos.',
    tipo_producto: 'SUSCRIPCION',
    categoria: 2,
    categoria_nombre: 'Planes Operativos',
    activo: true,
    es_destacado: true,
    mostrar_en_landing: true,
    orden_landing: 2,
    suscripcion: {
      periodo_facturacion_dias: 30,
      cantidad_mantenimientos_incluidos: 2,
      nivel_cobertura: 'Estándar',
      renovacion_automatica: true,
    },
    variantes: [{ id: 101, sku: 'SUB-MES-01', precio: 5000, atributos: [] }],
    especificaciones: [],
  },
  {
    id: 12,
    nombre: 'Fumigación Agrícola',
    descripcion: 'Servicio de aspersión aérea.',
    tipo_producto: 'SERVICIO',
    categoria: 3,
    categoria_nombre: 'Operaciones Aéreas',
    activo: true,
    es_destacado: false,
    mostrar_en_landing: false,
    orden_landing: 0,
    variantes: [{ id: 102, sku: 'SRV-FUM-01', precio: 6500, atributos: [] }],
    especificaciones: [],
  },
];

describe('AdminPrecios', () => {
  beforeEach(() => {
    // Limpia mocks y configura token de administrador antes de cada prueba
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
  });

  function mockFetchCatalogo(extraHandler) {
    // Responde a endpoints de productos y categorías del administrador
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (extraHandler) {
        const custom = await extraHandler(url, opts);
        if (custom) return custom;
      }
      if (url.includes('/catalogo/admin/productos/')) {
        return { ok: true, json: async () => productosMock };
      }
      if (url.includes('/catalogo/admin/categorias/')) {
        return { ok: true, json: async () => categoriasMock };
      }
      return { ok: false, json: async () => ({}) };
    });
  }

  test('filtra por pestañas (Artículos, Suscripciones, Servicios) y busca por texto', async () => {
    mockFetchCatalogo();

    render(<AdminPrecios />);

    // Pestaña Artículos por defecto muestra DJI Mavic 3 Pro y oculta planes/servicios
    expect(
      (await screen.findAllByText('DJI Mavic 3 Pro')).length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('L. 45,000.00')).toBeTruthy();
    expect(screen.queryByText('Plan Mensual Flota')).toBeNull();
    expect(screen.queryByText('Fumigación Agrícola')).toBeNull();

    // Cambia a pestaña Suscripciones y verifica el ciclo mensual
    fireEvent.click(screen.getByRole('tab', { name: 'Suscripciones' }));
    expect(screen.getByText('Plan Mensual Flota')).toBeTruthy();
    expect(screen.getByText('Mensual (30 d)')).toBeTruthy();

    // Cambia a pestaña Servicios y busca por texto
    fireEvent.click(screen.getByRole('tab', { name: 'Servicios' }));
    expect(screen.getByText('Fumigación Agrícola')).toBeTruthy();

    fireEvent.change(
      screen.getByPlaceholderText('Buscar por nombre, marca, SKU...'),
      { target: { value: 'Inexistente' } }
    );
    expect(
      screen.getByText('No se encontraron productos con los filtros seleccionados.')
    ).toBeTruthy();
  });

  test('ejecuta toggle rápido de destacado y elimina un producto tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const fetchSpy = mockFetchCatalogo(async (url, opts) => {
      if (url.endsWith('/catalogo/admin/productos/10/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({ ...productosMock[0], es_destacado: true }),
        };
      }
      if (url.endsWith('/catalogo/admin/productos/10/') && opts?.method === 'DELETE') {
        return { ok: true, json: async () => ({}) };
      }
      return null;
    });

    render(<AdminPrecios />);
    await screen.findAllByText('DJI Mavic 3 Pro');

    // Alterna Destacado en la fila del artículo 10
    fireEvent.click(screen.getByTitle('Destacado'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/catalogo/admin/productos/10/'),
        expect.objectContaining({
          method: 'PATCH',
          body: JSON.stringify({ es_destacado: true }),
        })
      );
    });

    // Elimina el producto 10 y verifica la alerta de confirmación
    fireEvent.click(screen.getByTitle('Eliminar producto'));
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/catalogo/admin/productos/10/'),
        expect.objectContaining({ method: 'DELETE' })
      );
    });
    expect(
      await screen.findByText('Producto eliminado correctamente.')
    ).toBeTruthy();
    expect(screen.queryAllByText('DJI Mavic 3 Pro').length).toBe(0);
  });

  test('abre el modal de nuevo producto, valida nombre obligatorio y crea un producto', async () => {
    const listaActualizada = [
      ...productosMock,
      {
        id: 13,
        nombre: 'Autel EVO Lite+',
        descripcion: 'Dron compacto.',
        tipo_producto: 'ARTICULO',
        categoria: 1,
        categoria_nombre: 'Drones',
        activo: true,
        es_destacado: false,
        mostrar_en_landing: false,
        orden_landing: 0,
        variantes: [{ id: 103, sku: 'AUT-EVO-01', precio: 28000, atributos: [] }],
        especificaciones: [],
      },
    ];
    let productosRespuesta = productosMock;

    const fetchSpy = mockFetchCatalogo(async (url, opts) => {
      if (url.endsWith('/catalogo/admin/productos/') && opts?.method === 'POST') {
        productosRespuesta = listaActualizada;
        return { ok: true, json: async () => listaActualizada[3] };
      }
      if (url.includes('/catalogo/admin/productos/')) {
        return { ok: true, json: async () => productosRespuesta };
      }
      return null;
    });

    render(<AdminPrecios />);
    await screen.findAllByText('DJI Mavic 3 Pro');

    // Abre el modal y prueba guardar sin nombre para verificar validación
    fireEvent.click(screen.getByRole('button', { name: /Nuevo Producto/i }));
    expect(screen.getByText('Crear Nuevo Producto')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));
    expect(
      await screen.findByText('El nombre del producto es obligatorio.')
    ).toBeTruthy();

    // Completa nombre (textInputs[1], pues [0] es el buscador) y variante
    const textInputs = screen.getAllByRole('textbox');
    fireEvent.change(textInputs[1], { target: { value: 'Autel EVO Lite+' } });

    fireEvent.click(screen.getByRole('tab', { name: 'Variantes y Precios' }));
    const variantInputs = screen.getAllByRole('textbox');
    const numberInputs = screen.getAllByRole('spinbutton');
    fireEvent.change(variantInputs[1], { target: { value: 'AUT-EVO-01' } });
    fireEvent.change(numberInputs[numberInputs.length - 1], {
      target: { value: '28000' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Crear Producto' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/catalogo/admin/productos/'),
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(
      await screen.findByText('Producto creado con éxito.')
    ).toBeTruthy();
    expect(await screen.findByText('Autel EVO Lite+')).toBeTruthy();
  });
});