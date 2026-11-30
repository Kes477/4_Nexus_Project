import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Edit3, Trash2, Search, Package, CreditCard, Wrench, Star, Globe, Layers, ListChecks, X, CheckCircle, AlertCircle, Copy, Check, Loader2 } from 'lucide-react';
import { Button, Tabs, Input, Toggle } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';
import { PERMISOS } from '../../config/permisos';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const estadoInicialProducto = {
  id: null,
  categoria: '',
  nombre: '',
  descripcion: '',
  tipo_producto: 'ARTICULO',
  activo: true,
  es_destacado: false,
  mostrar_en_landing: false,
  orden_landing: 0,
  articulo: {
    marca: '',
    modelo: '',
    peso_kg: '',
    dimensiones: '',
    tiempo_vuelo_max_min: '',
    alcance_max_km: '',
  },
  suscripcion: {
    periodo_facturacion_dias: 30,
    cantidad_mantenimientos_incluidos: 0,
    nivel_cobertura: '',
    renovacion_automatica: true,
  },
  especificaciones: [],
  variantes: [],
};

const formatPrice = (precio) =>
  precio !== null && precio !== undefined
    ? `L. ${Number(precio).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`
    : 'Sin precio';

export default function AdminPrecios() {
  const { tienePermiso } = useSesion();

  const consultar = tienePermiso(PERMISOS.CONSULTAR_PRODUCTOS);
  const crear = consultar && tienePermiso(PERMISOS.CREAR_PRODUCTOS);
  const editar = consultar && tienePermiso(PERMISOS.EDITAR_PRODUCTOS);
  const eliminar = consultar && tienePermiso(PERMISOS.ELIMINAR_PRODUCTOS);
  const editarPrecios = consultar && tienePermiso(PERMISOS.EDITAR_PRECIOS);
  const [tab, setTab] = useState(0);
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState(0);
  const [formData, setFormData] = useState(estadoInicialProducto);
  const [guardando, setGuardando] = useState(false);
  const [cargandoAccion, setCargandoAccion] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [exitoMsg, setExitoMsg] = useState('');
  const [copiadoKey, setCopiadoKey] = useState(null);

  const formRef = useRef(null);

  const getHeaders = () => {
    const token = localStorage.getItem('access_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const copiarTexto = async (texto, clave) => {
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoKey(clave);
      setTimeout(() => setCopiadoKey(null), 1500);
    } catch (error) {
      console.error(error);
    }
  };

  const cargarDatos = useCallback(async () => {
    try {
      const [resProd, resCat] = await Promise.all([
        fetch(`${API_URL}/catalogo/admin/productos/`, { headers: getHeaders() }),
        fetch(`${API_URL}/catalogo/categorias/`, { headers: getHeaders() }),
      ]);

      if (resProd.ok) {
        const dataProd = await resProd.json();
        setProductos(Array.isArray(dataProd) ? dataProd : (dataProd.results || []));
      }
      if (resCat.ok) {
        const dataCat = await resCat.json();
        setCategorias(Array.isArray(dataCat) ? dataCat : (dataCat.results || []));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    let cancelado = false;

    const inicializar = async () => {
      try {
        const [resProd, resCat] = await Promise.all([
          fetch(`${API_URL}/catalogo/admin/productos/`, { headers: getHeaders() }),
          fetch(`${API_URL}/catalogo/categorias/`, { headers: getHeaders() }),
        ]);

        if (cancelado) return;

        if (resProd.ok) {
          const dataProd = await resProd.json();
          setProductos(Array.isArray(dataProd) ? dataProd : (dataProd.results || []));
        }
        if (resCat.ok) {
          const dataCat = await resCat.json();
          setCategorias(Array.isArray(dataCat) ? dataCat : (dataCat.results || []));
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    };

    inicializar();

    return () => {
      cancelado = true;
    };
  }, []);

  const abrirModalNuevo = () => {
    if (!crear) return;
    const tipoPorTab = tab === 0 ? 'ARTICULO' : tab === 1 ? 'SUSCRIPCION' : 'SERVICIO';
    setErrorMsg('');
    setModalTab(0);
    setFormData({
      ...estadoInicialProducto,
      categoria: categorias[0]?.id || '',
      tipo_producto: tipoPorTab,
      articulo: {
        marca: '',
        modelo: '',
        peso_kg: '',
        dimensiones: '',
        tiempo_vuelo_max_min: '',
        alcance_max_km: '',
      },
      suscripcion: {
        periodo_facturacion_dias: 30,
        cantidad_mantenimientos_incluidos: 0,
        nivel_cobertura: '',
        renovacion_automatica: true,
      },
      especificaciones: [],
      variantes: [{ sku: '', precio: '', atributos: [] }],
    });
    setIsModalOpen(true);
  };

  const abrirModalEditar = (prod) => {
    if (!editar) return;
    setErrorMsg('');
    setModalTab(0);
    setFormData({
      id: prod.id,
      categoria: prod.categoria || '',
      nombre: prod.nombre || '',
      descripcion: prod.descripcion || '',
      tipo_producto: prod.tipo_producto || 'ARTICULO',
      activo: prod.activo ?? true,
      es_destacado: prod.es_destacado ?? false,
      mostrar_en_landing: prod.mostrar_en_landing ?? false,
      orden_landing: prod.orden_landing ?? 0,
      articulo: prod.articulo
        ? {
            marca: prod.articulo.marca || '',
            modelo: prod.articulo.modelo || '',
            peso_kg: prod.articulo.peso_kg ?? '',
            dimensiones: prod.articulo.dimensiones || '',
            tiempo_vuelo_max_min: prod.articulo.tiempo_vuelo_max_min ?? '',
            alcance_max_km: prod.articulo.alcance_max_km ?? '',
          }
        : {
            marca: '',
            modelo: '',
            peso_kg: '',
            dimensiones: '',
            tiempo_vuelo_max_min: '',
            alcance_max_km: '',
          },
      suscripcion: prod.suscripcion
        ? {
            periodo_facturacion_dias: prod.suscripcion.periodo_facturacion_dias || 30,
            cantidad_mantenimientos_incluidos: prod.suscripcion.cantidad_mantenimientos_incluidos ?? 0,
            nivel_cobertura: prod.suscripcion.nivel_cobertura || '',
            renovacion_automatica: prod.suscripcion.renovacion_automatica ?? true,
          }
        : {
            periodo_facturacion_dias: 30,
            cantidad_mantenimientos_incluidos: 0,
            nivel_cobertura: '',
            renovacion_automatica: true,
          },
      especificaciones: prod.especificaciones ? prod.especificaciones.map(e => ({ ...e })) : [],
      variantes: prod.variantes
        ? prod.variantes.map(v => ({
            id: v.id,
            sku: v.sku || '',
            precio: v.precio ?? '',
            atributos: v.atributos ? v.atributos.map(a => ({ ...a })) : [],
          }))
        : [],
    });
    setIsModalOpen(true);
  };

  const handleToggleRapido = async (prod, campo) => {
    if (!editar) return;
    const key = `${prod.id}-${campo}`;
    if (cargandoAccion[key]) return;

    setCargandoAccion(prev => ({ ...prev, [key]: true }));
    try {
      const res = await fetch(`${API_URL}/catalogo/admin/productos/${prod.id}/`, {
        method: 'PATCH',
        headers: getHeaders(),
        body: JSON.stringify({ [campo]: !prod[campo] }),
      });
      if (res.ok) {
        const actualizado = await res.json();
        setProductos(prev => prev.map(p => (p.id === prod.id ? actualizado : p)));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setCargandoAccion(prev => {
        const copia = { ...prev };
        delete copia[key];
        return copia;
      });
    }
  };

  const handleEliminar = async (prod) => {
    if (!eliminar) return;
    const key = `${prod.id}-eliminar`;
    if (cargandoAccion[key]) return;
    if (!window.confirm(`¿Eliminar el producto "${prod.nombre}"? Esta acción no se puede deshacer.`)) return;

    setCargandoAccion(prev => ({ ...prev, [key]: true }));
    try {
      const res = await fetch(`${API_URL}/catalogo/admin/productos/${prod.id}/`, {
        method: 'DELETE',
        headers: getHeaders(),
      });
      if (res.ok) {
        setProductos(prev => prev.filter(p => p.id !== prod.id));
        mostrarAlertaExito('Producto eliminado correctamente.');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setCargandoAccion(prev => {
        const copia = { ...prev };
        delete copia[key];
        return copia;
      });
    }
  };

  const mostrarAlertaExito = (texto) => {
    setExitoMsg(texto);
    setTimeout(() => setExitoMsg(''), 3500);
  };

  const [editorPrecio, setEditorPrecio] = useState(null);
  const [guardandoPrecio, setGuardandoPrecio] = useState(false);
  const [errorPrecio, setErrorPrecio] = useState('');

  const abrirEditorPrecio = (producto) => {
    if (!editarPrecios || !producto.variantes?.length) return;

    const variante = producto.variantes[0];

    setErrorPrecio('');
    setEditorPrecio({
      producto,
      varianteId: variante.id,
      precio: String(variante.precio)
    });
  };

  const guardarPrecio = async (evento) => {
    evento.preventDefault();

    if (!editarPrecios || !editorPrecio || guardandoPrecio) return;

    const precio = editorPrecio.precio.trim();

    if (!/^\d{1,10}(\.\d{1,2})?$/.test(precio) || Number(precio) <= 0) {
      setErrorPrecio('Introduce un precio positivo con hasta dos decimales.');
      return;
    }

    setGuardandoPrecio(true);
    setErrorPrecio('');

    try {
      const { producto, varianteId } = editorPrecio;

      const respuesta = await fetch(
        `${API_URL}/catalogo/admin/productos/${producto.id}/variantes/${varianteId}/precio/`,
        {
          method: 'PATCH',
          headers: getHeaders(),
          body: JSON.stringify({ precio })
        }
      );

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        setErrorPrecio(formatearError(datos));
        return;
      }

      setEditorPrecio(null);
      await cargarDatos();
      mostrarAlertaExito('Precio actualizado correctamente.');
    } catch {
      setErrorPrecio('No fue posible actualizar el precio.');
    } finally {
      setGuardandoPrecio(false);
    }
  };

  const formatearError = (data) => {
    if (typeof data === 'string') return data;
    if (Array.isArray(data)) return data.join(', ');
    if (typeof data === 'object' && data !== null) {
      return Object.entries(data)
        .map(([k, v]) => `${k}: ${formatearError(v)}`)
        .join(' | ');
    }
    return 'Error al guardar el producto.';
  };

  const handleGuardar = async () => {
    if (formData.id ? !editar : !crear) return;
    setErrorMsg('');

    if (!formData.nombre.trim()) {
      setModalTab(0);
      setErrorMsg('El nombre del producto es obligatorio.');
      return;
    }

    if (!formData.categoria) {
      setModalTab(0);
      setErrorMsg('Debes seleccionar una categoría.');
      return;
    }

    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }

    setGuardando(true);

    const payload = {
      categoria: Number(formData.categoria),
      nombre: formData.nombre,
      descripcion: formData.descripcion,
      tipo_producto: formData.tipo_producto,
      activo: formData.activo,
      es_destacado: formData.es_destacado,
      mostrar_en_landing: formData.mostrar_en_landing,
      orden_landing: Number(formData.orden_landing) || 0,
      especificaciones: formData.especificaciones.filter(esp => esp.clave_espec.trim() && esp.valor_espec.trim()),
      variantes: formData.variantes
        .filter(v => v.sku.trim() && Number(v.precio) > 0)
        .map(v => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.trim(),
          precio: Number(v.precio),
          atributos: (v.atributos || []).filter(a => a.nombre_atributo.trim() && a.valor_atributo.trim()),
        })),
    };

    if (formData.tipo_producto === 'ARTICULO') {
      payload.articulo = {
        marca: formData.articulo.marca,
        modelo: formData.articulo.modelo,
        peso_kg: formData.articulo.peso_kg !== '' ? Number(formData.articulo.peso_kg) : null,
        dimensiones: formData.articulo.dimensiones,
        tiempo_vuelo_max_min:
          formData.articulo.tiempo_vuelo_max_min !== '' ? Number(formData.articulo.tiempo_vuelo_max_min) : null,
        alcance_max_km:
          formData.articulo.alcance_max_km !== '' ? Number(formData.articulo.alcance_max_km) : null,
      };
    } else if (formData.tipo_producto === 'SUSCRIPCION') {
      payload.suscripcion = {
        periodo_facturacion_dias: Number(formData.suscripcion.periodo_facturacion_dias),
        cantidad_mantenimientos_incluidos: Number(formData.suscripcion.cantidad_mantenimientos_incluidos) || 0,
        nivel_cobertura: formData.suscripcion.nivel_cobertura,
        renovacion_automatica: Boolean(formData.suscripcion.renovacion_automatica),
      };
    }

    try {
      const esEdicion = Boolean(formData.id);
      const url = esEdicion
        ? `${API_URL}/catalogo/admin/productos/${formData.id}/`
        : `${API_URL}/catalogo/admin/productos/`;
      const method = esEdicion ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(formatearError(data));
        setGuardando(false);
        return;
      }

      await cargarDatos();
      setIsModalOpen(false);
      mostrarAlertaExito(esEdicion ? 'Producto actualizado con éxito.' : 'Producto creado con éxito.');
    } catch {
      setErrorMsg('Error de conexión con el servidor.');
    } finally {
      setGuardando(false);
    }
  };

  const agregarEspecificacion = () => {
    setFormData({
      ...formData,
      especificaciones: [...formData.especificaciones, { clave_espec: '', valor_espec: '' }],
    });
  };

  const actualizarEspecificacion = (index, campo, valor) => {
    const nuevas = formData.especificaciones.map((esp, i) =>
      i === index ? { ...esp, [campo]: valor } : esp
    );
    setFormData({ ...formData, especificaciones: nuevas });
  };

  const eliminarEspecificacion = (index) => {
    setFormData({
      ...formData,
      especificaciones: formData.especificaciones.filter((_, i) => i !== index),
    });
  };

  const agregarVariante = () => {
    if (formData.id && !editarPrecios) return;
    setFormData({
      ...formData,
      variantes: [...formData.variantes, { sku: '', precio: '', atributos: [] }],
    });
  };

  const actualizarVariante = (index, campo, valor) => {
    if (formData.id && campo === 'precio' && !editarPrecios) return;
    const nuevas = formData.variantes.map((v, i) =>
      i === index ? { ...v, [campo]: valor } : v
    );
    setFormData({ ...formData, variantes: nuevas });
  };

  const eliminarVariante = (index) => {
    if (formData.id && !editarPrecios) return;
    setFormData({
      ...formData,
      variantes: formData.variantes.filter((_, i) => i !== index),
    });
  };

  const agregarAtributoVariante = (varIndex) => {
    const nuevas = formData.variantes.map((v, i) =>
      i === varIndex
        ? { ...v, atributos: [...(v.atributos || []), { nombre_atributo: '', valor_atributo: '' }] }
        : v
    );
    setFormData({ ...formData, variantes: nuevas });
  };

  const actualizarAtributoVariante = (varIndex, attrIndex, campo, valor) => {
    const nuevas = formData.variantes.map((v, i) => {
      if (i !== varIndex) return v;
      const nuevosAttrs = v.atributos.map((a, j) =>
        j === attrIndex ? { ...a, [campo]: valor } : a
      );
      return { ...v, atributos: nuevosAttrs };
    });
    setFormData({ ...formData, variantes: nuevas });
  };

  const eliminarAtributoVariante = (varIndex, attrIndex) => {
    const nuevas = formData.variantes.map((v, i) => {
      if (i !== varIndex) return v;
      return { ...v, atributos: v.atributos.filter((_, j) => j !== attrIndex) };
    });
    setFormData({ ...formData, variantes: nuevas });
  };

  const productosFiltrados = productos.filter(prod => {
    if (tab === 0 && prod.tipo_producto !== 'ARTICULO') return false;
    if (tab === 1 && prod.tipo_producto !== 'SUSCRIPCION') return false;
    if (tab === 2 && prod.tipo_producto !== 'SERVICIO') return false;

    if (filtroCategoria && String(prod.categoria) !== String(filtroCategoria)) return false;
    if (filtroEstado === 'activos' && !prod.activo) return false;
    if (filtroEstado === 'inactivos' && prod.activo) return false;

    if (busqueda.trim()) {
      const q = busqueda.toLowerCase();
      const coincideNombre = prod.nombre?.toLowerCase().includes(q);
      const coincideMarca = prod.articulo?.marca?.toLowerCase().includes(q);
      const coincideModelo = prod.articulo?.modelo?.toLowerCase().includes(q);
      const coincideSku = prod.variantes?.some(v => v.sku?.toLowerCase().includes(q));
      if (!coincideNombre && !coincideMarca && !coincideModelo && !coincideSku) return false;
    }

    return true;
  });

  const obtenerPrecioMinimo = (variantes) => {
    if (!variantes || variantes.length === 0) return null;
    const precios = variantes.map(v => Number(v.precio)).filter(n => !isNaN(n));
    if (precios.length === 0) return null;
    return Math.min(...precios);
  };

  const getCicloTexto = (dias) => {
    if (dias === 30) return 'Mensual (30 d)';
    if (dias === 90) return 'Trimestral (90 d)';
    if (dias === 365) return 'Anual (365 d)';
    return dias ? `${dias} días` : '-';
  };

  const tableHeaderStyle = {
    backgroundColor: 'var(--bg-color)',
    borderBottom: '2px solid var(--light-gray)',
    padding: '14px 16px',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'var(--text-light)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    textAlign: 'left',
  };

  const tableCellStyle = {
    padding: '14px 16px',
    fontSize: '14px',
    borderBottom: '1px solid var(--light-gray)',
    color: 'var(--color-dark)',
    verticalAlign: 'middle',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '12px',
    fontWeight: 'bold',
    color: 'var(--text-light)',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.3px',
  };

  const dropdownSelectStyle = (variant = 'dark', fullWidth = false) => ({
    appearance: 'none',
    background: `url('data:image/svg+xml;utf8,<svg fill="white" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="M7 10l5 5 5-5z"/><path d="M0 0h24v24H0z" fill="none"/></svg>') no-repeat right 10px center`,
    backgroundColor: variant === 'dark' ? 'var(--color-dark)' : 'var(--color-primary)',
    color: 'white',
    fontWeight: '500',
    padding: '10px 36px 10px 14px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    width: fullWidth ? '100%' : 'auto',
    flexShrink: 0,
  });

  const deleteBtnStyle = {
    background: 'rgba(240, 37, 88, 0.1)',
    border: '1px solid rgba(240, 37, 88, 0.25)',
    color: 'var(--color-danger)',
    padding: '8px 10px',
    borderRadius: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  };

  const clipboardBtnStyle = {
    background: 'var(--bg-color)',
    border: '1px solid var(--light-gray)',
    color: 'var(--text-light)',
    padding: '8px',
    borderRadius: '6px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'all 0.2s ease',
  };

  const textareaStyle = {
    width: '100%',
    padding: '10px 12px',
    borderRadius: '6px',
    border: '1px solid var(--light-gray)',
    backgroundColor: 'var(--white)',
    color: 'var(--color-dark)',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    resize: 'vertical',
  };

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        padding: '32px 48px',
        boxSizing: 'border-box',
        backgroundColor: 'var(--bg-color)',
        color: 'var(--color-dark)',
        fontFamily: "'Roboto', sans-serif",
      }}
    >
      <style>{`
        .modal-custom-scroll::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .modal-custom-scroll::-webkit-scrollbar-track {
          background: transparent;
          border-radius: 10px;
        }
        .modal-custom-scroll::-webkit-scrollbar-thumb {
          background: rgba(4, 201, 166, 0.35);
          border-radius: 10px;
        }
        .modal-custom-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(4, 201, 166, 0.7);
        }
        .modal-custom-scroll {
          scrollbar-width: thin;
          scrollbar-color: rgba(4, 201, 166, 0.35) transparent;
        }
        @keyframes admin-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .admin-spin {
          animation: admin-spin 0.8s linear infinite;
        }
        .quick-action-btn {
          background: transparent;
          border: 1px solid transparent;
          border-radius: 7px;
          padding: 6px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .quick-action-btn:hover:not(:disabled) {
          background: var(--bg-color);
          border-color: var(--light-gray);
          transform: translateY(-1px);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
          opacity: 1 !important;
        }
        .quick-action-btn:disabled {
          cursor: wait;
          opacity: 0.7 !important;
        }
        .quick-action-delete {
          background: rgba(240, 37, 88, 0.08);
          border: 1px solid rgba(240, 37, 88, 0.2);
          color: var(--color-danger);
          border-radius: 7px;
          padding: 6px 8px;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .quick-action-delete:hover:not(:disabled) {
          background: rgba(240, 37, 88, 0.16);
          border-color: var(--color-danger);
          transform: translateY(-1px);
          box-shadow: 0 2px 6px rgba(240, 37, 88, 0.2);
        }
        .quick-action-delete:disabled {
          cursor: wait;
          opacity: 0.7;
        }
      `}</style>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '28px', fontWeight: '900', color: 'var(--color-dark)' }}>
            Precios y Tarifas
          </h1>
          <p style={{ margin: '6px 0 0 0', fontSize: '15px', color: 'var(--text-light)', fontWeight: '500' }}>
            Configura precios, variantes, planes de suscripción y estado de los productos en vista tabular.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" disabled={!crear} onClick={abrirModalNuevo}>
          <Plus size={16} style={{ marginRight: '6px' }} />
          Nuevo Producto
        </Button>
      </div>

      {exitoMsg && (
        <div
          style={{
            marginBottom: '20px',
            padding: '14px 18px',
            borderRadius: '8px',
            backgroundColor: 'rgba(4, 201, 166, 0.12)',
            border: '1px solid var(--color-primary)',
            color: 'var(--color-dark)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: '600',
            fontSize: '14px',
          }}
        >
          <CheckCircle size={18} color="var(--color-primary)" />
          {exitoMsg}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
        }}
      >
        <Tabs
          tabs={['Artículos', 'Suscripciones', 'Servicios']}
          activeTab={tab}
          onChange={setTab}
        />

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'nowrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '240px', flexShrink: 0 }}>
            <Search
              size={16}
              color="#94a3b8"
              style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              placeholder="Buscar por nombre, marca, SKU..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              style={{
                width: '100%',
                padding: '10px 14px 10px 38px',
                borderRadius: '6px',
                border: '1px solid var(--light-gray)',
                backgroundColor: 'var(--white)',
                color: 'var(--color-dark)',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            style={dropdownSelectStyle('dark', false)}
          >
            <option value="">Todas las categorías</option>
            {categorias.map(cat => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
              </option>
            ))}
          </select>

          <select
            value={filtroEstado}
            onChange={(e) => setFiltroEstado(e.target.value)}
            style={dropdownSelectStyle('primary', false)}
          >
            <option value="todos">Todos los estados</option>
            <option value="activos">Activos</option>
            <option value="inactivos">Inactivos</option>
          </select>
        </div>
      </div>

      <div
        style={{
          backgroundColor: 'var(--white)',
          border: '1px solid var(--light-gray)',
          borderRadius: '8px',
          overflow: 'hidden',
          boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>
                <th style={tableHeaderStyle}>Producto</th>
                <th style={tableHeaderStyle}>Categoría</th>
                {tab === 0 && <th style={tableHeaderStyle}>Marca / Modelo</th>}
                {tab === 1 && <th style={tableHeaderStyle}>Ciclo</th>}
                <th style={tableHeaderStyle}>Precio Desde</th>
                <th style={{ ...tableHeaderStyle, textAlign: 'center' }}>Variantes</th>
                <th style={{ ...tableHeaderStyle, textAlign: 'center' }}>Destacado</th>
                <th style={{ ...tableHeaderStyle, textAlign: 'center' }}>Landing</th>
                <th style={{ ...tableHeaderStyle, textAlign: 'center' }}>Activo</th>
                <th style={{ ...tableHeaderStyle, textAlign: 'center' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan={tab === 2 ? 8 : 9} style={{ ...tableCellStyle, textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                    Cargando productos del catálogo...
                  </td>
                </tr>
              ) : productosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={tab === 2 ? 8 : 9} style={{ ...tableCellStyle, textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                    No se encontraron productos con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                productosFiltrados.map(prod => {
                  const precioMin = obtenerPrecioMinimo(prod.variantes);
                  const cargandoActivo = Boolean(cargandoAccion[`${prod.id}-activo`]);
                  const cargandoDestacado = Boolean(cargandoAccion[`${prod.id}-es_destacado`]);
                  const cargandoLanding = Boolean(cargandoAccion[`${prod.id}-mostrar_en_landing`]);
                  const cargandoEliminar = Boolean(cargandoAccion[`${prod.id}-eliminar`]);

                  return (
                    <tr
                      key={prod.id}
                      style={{ opacity: prod.activo ? 1 : 0.65 }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-color)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={tableCellStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '8px',
                              backgroundColor: 'rgba(4, 201, 166, 0.1)',
                              color: 'var(--color-primary)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {prod.tipo_producto === 'SUSCRIPCION' ? (
                              <CreditCard size={17} />
                            ) : prod.tipo_producto === 'SERVICIO' ? (
                              <Wrench size={17} />
                            ) : (
                              <Package size={17} />
                            )}
                          </div>
                          <div>
                            <div style={{ fontWeight: 'bold', color: 'var(--color-dark)' }}>{prod.nombre}</div>
                            {prod.variantes?.[0]?.sku && (
                              <div style={{ fontSize: '12px', color: 'var(--text-light)', fontFamily: 'monospace' }}>
                                {prod.variantes[0].sku}
                                {prod.variantes.length > 1 ? ` (+${prod.variantes.length - 1})` : ''}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td style={tableCellStyle}>{prod.categoria_nombre || 'Sin categoría'}</td>

                      {tab === 0 && (
                        <td style={tableCellStyle}>
                          {[prod.articulo?.marca, prod.articulo?.modelo].filter(Boolean).join(' ') || '-'}
                        </td>
                      )}

                      {tab === 1 && (
                        <td style={tableCellStyle}>
                          {getCicloTexto(prod.suscripcion?.periodo_facturacion_dias)}
                        </td>
                      )}

                      <td style={{ ...tableCellStyle, fontFamily: 'monospace', fontWeight: 'bold', color: 'var(--color-primary)' }}>
                        {formatPrice(precioMin)}
                      </td>

                      <td style={{ ...tableCellStyle, textAlign: 'center', fontWeight: 'bold' }}>
                        {prod.variantes?.length || 0}
                      </td>

                      <td style={{ ...tableCellStyle, textAlign: 'center' }}>
                        <button
                          type="button"
                          className="quick-action-btn"
                          disabled={!editar || cargandoDestacado}
                          onClick={() => handleToggleRapido(prod, 'es_destacado')}
                          title="Destacado"
                          style={{
                            color: prod.es_destacado ? '#f1be26' : 'var(--text-light)',
                            opacity: prod.es_destacado ? 1 : 0.5,
                          }}
                        >
                          {cargandoDestacado ? (
                            <Loader2 size={16} className="admin-spin" color="#f1be26" />
                          ) : (
                            <Star size={16} fill={prod.es_destacado ? '#f1be26' : 'none'} />
                          )}
                        </button>
                      </td>

                      <td style={{ ...tableCellStyle, textAlign: 'center' }}>
                        <button
                          type="button"
                          className="quick-action-btn"
                          disabled={!editar || cargandoLanding}
                          onClick={() => handleToggleRapido(prod, 'mostrar_en_landing')}
                          title="Mostrar en Landing"
                          style={{
                            color: prod.mostrar_en_landing ? 'var(--color-primary)' : 'var(--text-light)',
                            opacity: prod.mostrar_en_landing ? 1 : 0.5,
                          }}
                        >
                          {cargandoLanding ? (
                            <Loader2 size={16} className="admin-spin" color="var(--color-primary)" />
                          ) : (
                            <Globe size={16} />
                          )}
                        </button>
                      </td>

                      <td style={{ ...tableCellStyle, textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <Toggle
                            checked={prod.activo}
                            disabled={!editar || cargandoActivo}
                            onChange={() => handleToggleRapido(prod, 'activo')}
                          />
                          {cargandoActivo && <Loader2 size={13} className="admin-spin" color="var(--color-primary)" />}
                        </div>
                      </td>

                      <td style={{ ...tableCellStyle, textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <Button type="button" variant="outline-dark" size="sm" disabled={!editar} onClick={() => abrirModalEditar(prod)}>
                            <Edit3 size={14} style={{ marginRight: '4px' }} /> Editar
                          </Button>
                          {editarPrecios && (
                            <Button
                              type="button"
                              variant="outline-dark"
                              size="sm"
                              disabled={!prod.variantes?.length}
                              onClick={() => abrirEditorPrecio(prod)}
                            >
                              Editar precio
                            </Button>
                          )}

                          <button
                            type="button"
                            className="quick-action-delete"
                            disabled={!eliminar || cargandoEliminar}
                            onClick={() => handleEliminar(prod)}
                            title="Eliminar producto"
                          >
                            {cargandoEliminar ? (
                              <Loader2 size={15} className="admin-spin" />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(44, 54, 94, 0.7)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 2000,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--white)',
              borderRadius: '8px',
              width: '92vw',
              maxWidth: '920px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.2)',
              border: '1px solid var(--light-gray)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '20px 28px 8px 28px',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '20px', fontWeight: '800', color: 'var(--color-dark)' }}>
                {formData.id ? `Editar Producto: ${formData.nombre}` : 'Crear Nuevo Producto'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-light)',
                  display: 'flex',
                  padding: '4px',
                  borderRadius: '6px',
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '8px 28px 0 28px' }}>
              {errorMsg && (
                <div
                  style={{
                    marginBottom: '14px',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(240, 37, 88, 0.1)',
                    border: '1px solid var(--color-danger)',
                    color: 'var(--color-danger)',
                    fontSize: '13px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <AlertCircle size={18} style={{ flexShrink: 0 }} />
                  <span style={{ wordBreak: 'break-word' }}>{errorMsg}</span>
                </div>
              )}

              <div>
                <Tabs
                  tabs={['General', 'Detalles Técnicos', 'Variantes y Precios', 'Especificaciones']}
                  activeTab={modalTab}
                  onChange={setModalTab}
                />
              </div>
            </div>

            <form
              ref={formRef}
              onSubmit={(e) => e.preventDefault()}
              style={{ display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ padding: '20px 28px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {modalTab === 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '16px' }}>
                      <div>
                        <label style={labelStyle}>Nombre del Producto *</label>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <Input
                            value={formData.nombre}
                            onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => copiarTexto(formData.nombre, 'nombre')}
                            title="Copiar nombre"
                            style={{
                              ...clipboardBtnStyle,
                              color: copiadoKey === 'nombre' ? 'var(--color-primary)' : 'var(--text-light)',
                              borderColor: copiadoKey === 'nombre' ? 'var(--color-primary)' : 'var(--light-gray)',
                            }}
                          >
                            {copiadoKey === 'nombre' ? <Check size={14} /> : <Copy size={14} />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label style={labelStyle}>Categoría *</label>
                        <select
                          value={formData.categoria}
                          onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                          style={dropdownSelectStyle('dark', true)}
                          required
                        >
                          <option value="">Selecciona una categoría</option>
                          {categorias.map(cat => (
                            <option key={cat.id} value={cat.id}>
                              {cat.nombre}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label style={labelStyle}>Tipo de Producto *</label>
                        <select
                          value={formData.tipo_producto}
                          onChange={(e) => setFormData({ ...formData, tipo_producto: e.target.value })}
                          style={dropdownSelectStyle('primary', true)}
                          required
                        >
                          <option value="ARTICULO">Artículo</option>
                          <option value="SUSCRIPCION">Suscripción</option>
                          <option value="SERVICIO">Servicio</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Descripción</label>
                      <textarea
                        rows={3}
                        value={formData.descripcion}
                        onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                        style={textareaStyle}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(4, 1fr)',
                        gap: '16px',
                        alignItems: 'center',
                        padding: '14px 18px',
                        backgroundColor: 'var(--bg-color)',
                        borderRadius: '8px',
                        border: '1px solid var(--light-gray)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Toggle
                          checked={formData.activo}
                          onChange={(e) => setFormData({ ...formData, activo: e.target.checked })}
                        />
                        <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Activo</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Toggle
                          checked={formData.es_destacado}
                          onChange={(e) => setFormData({ ...formData, es_destacado: e.target.checked })}
                        />
                        <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Destacado</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Toggle
                          checked={formData.mostrar_en_landing}
                          onChange={(e) => setFormData({ ...formData, mostrar_en_landing: e.target.checked })}
                        />
                        <span style={{ fontSize: '13px', fontWeight: 'bold' }}>En Landing</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-light)', whiteSpace: 'nowrap' }}>
                          Orden:
                        </label>
                        <Input
                          type="number"
                          min="0"
                          value={formData.orden_landing}
                          onChange={(e) => setFormData({ ...formData, orden_landing: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {modalTab === 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {formData.tipo_producto === 'ARTICULO' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
                        <div>
                          <label style={labelStyle}>Marca</label>
                          <Input
                            value={formData.articulo.marca}
                            onChange={(e) =>
                              setFormData({ ...formData, articulo: { ...formData.articulo, marca: e.target.value } })
                            }
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Modelo</label>
                          <Input
                            value={formData.articulo.modelo}
                            onChange={(e) =>
                              setFormData({ ...formData, articulo: { ...formData.articulo, modelo: e.target.value } })
                            }
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Dimensiones</label>
                          <Input
                            value={formData.articulo.dimensiones}
                            onChange={(e) =>
                              setFormData({ ...formData, articulo: { ...formData.articulo, dimensiones: e.target.value } })
                            }
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Peso (kg)</label>
                          <Input
                            type="number"
                            step="0.001"
                            value={formData.articulo.peso_kg}
                            onChange={(e) =>
                              setFormData({ ...formData, articulo: { ...formData.articulo, peso_kg: e.target.value } })
                            }
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Vuelo máx. (min)</label>
                          <Input
                            type="number"
                            value={formData.articulo.tiempo_vuelo_max_min}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                articulo: { ...formData.articulo, tiempo_vuelo_max_min: e.target.value },
                              })
                            }
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Alcance máx. (km)</label>
                          <Input
                            type="number"
                            step="0.01"
                            value={formData.articulo.alcance_max_km}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                articulo: { ...formData.articulo, alcance_max_km: e.target.value },
                              })
                            }
                          />
                        </div>
                      </div>
                    )}

                    {formData.tipo_producto === 'SUSCRIPCION' && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', alignItems: 'end' }}>
                        <div>
                          <label style={labelStyle}>Periodo de Facturación *</label>
                          <select
                            value={formData.suscripcion.periodo_facturacion_dias}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                suscripcion: {
                                  ...formData.suscripcion,
                                  periodo_facturacion_dias: Number(e.target.value),
                                },
                              })
                            }
                            style={dropdownSelectStyle('dark', true)}
                          >
                            <option value={30}>30 días (Mensual)</option>
                            <option value={90}>90 días (Trimestral)</option>
                            <option value={365}>365 días (Anual)</option>
                          </select>
                        </div>

                        <div>
                          <label style={labelStyle}>Mantenimientos Incluidos</label>
                          <Input
                            type="number"
                            min="0"
                            value={formData.suscripcion.cantidad_mantenimientos_incluidos}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                suscripcion: {
                                  ...formData.suscripcion,
                                  cantidad_mantenimientos_incluidos: e.target.value,
                                },
                              })
                            }
                          />
                        </div>

                        <div>
                          <label style={labelStyle}>Nivel de Cobertura</label>
                          <Input
                            value={formData.suscripcion.nivel_cobertura}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                suscripcion: { ...formData.suscripcion, nivel_cobertura: e.target.value },
                              })
                            }
                          />
                        </div>

                        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '10px', paddingTop: '6px' }}>
                          <Toggle
                            checked={formData.suscripcion.renovacion_automatica}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                suscripcion: { ...formData.suscripcion, renovacion_automatica: e.target.checked },
                              })
                            }
                          />
                          <span style={{ fontSize: '13px', fontWeight: 'bold' }}>Renovación Automática</span>
                        </div>
                      </div>
                    )}

                    {formData.tipo_producto === 'SERVICIO' && (
                      <div
                        style={{
                          padding: '28px',
                          textAlign: 'center',
                          backgroundColor: 'var(--bg-color)',
                          borderRadius: '8px',
                          color: 'var(--text-light)',
                          fontSize: '14px',
                        }}
                      >
                        Los productos de tipo <strong>Servicio</strong> utilizan los datos generales, variantes de precio y especificaciones técnicas.
                      </div>
                    )}
                  </div>
                )}

                {modalTab === 2 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Layers size={16} color="var(--color-primary)" /> Variantes y Precios (SKU)
                      </span>
                      <Button type="button" variant="outline-dark" size="sm" disabled={Boolean(formData.id) && !editarPrecios} onClick={agregarVariante}>
                        <Plus size={14} style={{ marginRight: '4px' }} /> Agregar Variante
                      </Button>
                    </div>

                    {formData.variantes.length === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0 }}>
                        Agrega al menos una variante con SKU y precio mayor a 0.
                      </p>
                    ) : (
                      <div
                        className="modal-custom-scroll"
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '14px', maxHeight: '320px', overflowY: 'auto', paddingRight: '6px' }}
                      >
                        {formData.variantes.map((variante, vIdx) => (
                          <div
                            key={vIdx}
                            style={{
                              padding: '14px',
                              backgroundColor: 'var(--bg-color)',
                              borderRadius: '8px',
                              border: '1px solid var(--light-gray)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '12px',
                            }}
                          >
                            <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr auto', gap: '10px', alignItems: 'end' }}>
                              <div>
                                <label style={labelStyle}>SKU *</label>
                                <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
                                  <Input
                                    value={variante.sku}
                                    onChange={(e) => actualizarVariante(vIdx, 'sku', e.target.value)}
                                    required
                                  />
                                  <button
                                    type="button"
                                    onClick={() => copiarTexto(variante.sku, `sku-${vIdx}`)}
                                    title="Copiar SKU"
                                    style={{
                                      ...clipboardBtnStyle,
                                      background: 'var(--white)',
                                      color: copiadoKey === `sku-${vIdx}` ? 'var(--color-primary)' : 'var(--text-light)',
                                      borderColor: copiadoKey === `sku-${vIdx}` ? 'var(--color-primary)' : 'var(--light-gray)',
                                    }}
                                  >
                                    {copiadoKey === `sku-${vIdx}` ? <Check size={14} /> : <Copy size={14} />}
                                  </button>
                                </div>
                              </div>
                              <div>
                                <label style={labelStyle}>Precio (L.) *</label>
                                <Input
                                  type="number"
                                  step="0.01"
                                  min="0.01"
                                  value={variante.precio}
                                  readOnly={Boolean(formData.id) && !editarPrecios}
                                  onChange={(e) => actualizarVariante(vIdx, 'precio', e.target.value)}
                                  required
                                />
                              </div>
                              <button
                                type="button"
                                disabled={Boolean(formData.id) && !editarPrecios}
                                onClick={() => eliminarVariante(vIdx)}
                                title="Eliminar variante"
                                style={deleteBtnStyle}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>

                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--text-light)' }}>
                                  Atributos (Ej. Paquete: Combo)
                                </span>
                                <button
                                  type="button"
                                  onClick={() => agregarAtributoVariante(vIdx)}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--color-primary)',
                                    fontSize: '12px',
                                    fontWeight: 'bold',
                                    cursor: 'pointer',
                                  }}
                                >
                                  + Atributo
                                </button>
                              </div>

                              {(variante.atributos || []).map((attr, aIdx) => (
                                <div
                                  key={aIdx}
                                  style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '8px', alignItems: 'center', marginBottom: '6px' }}
                                >
                                  <Input
                                    placeholder="Nombre"
                                    value={attr.nombre_atributo}
                                    onChange={(e) => actualizarAtributoVariante(vIdx, aIdx, 'nombre_atributo', e.target.value)}
                                  />
                                  <Input
                                    placeholder="Valor"
                                    value={attr.valor_atributo}
                                    onChange={(e) => actualizarAtributoVariante(vIdx, aIdx, 'valor_atributo', e.target.value)}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => eliminarAtributoVariante(vIdx, aIdx)}
                                    title="Eliminar atributo"
                                    style={deleteBtnStyle}
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {modalTab === 3 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <ListChecks size={16} color="var(--color-primary)" /> Especificaciones Técnicas
                      </span>
                      <Button type="button" variant="outline-dark" size="sm" onClick={agregarEspecificacion}>
                        <Plus size={14} style={{ marginRight: '4px' }} /> Agregar Especificación
                      </Button>
                    </div>

                    {formData.especificaciones.length === 0 ? (
                      <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0 }}>
                        Sin especificaciones adicionales registradas.
                      </p>
                    ) : (
                      <div
                        className="modal-custom-scroll"
                        style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', maxHeight: '280px', overflowY: 'auto', paddingRight: '6px' }}
                      >
                        {formData.especificaciones.map((esp, idx) => (
                          <div
                            key={idx}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '1fr 1fr auto',
                              gap: '8px',
                              alignItems: 'center',
                              padding: '10px',
                              backgroundColor: 'var(--bg-color)',
                              borderRadius: '8px',
                            }}
                          >
                            <Input
                              placeholder="Clave (Ej. Sensor)"
                              value={esp.clave_espec}
                              onChange={(e) => actualizarEspecificacion(idx, 'clave_espec', e.target.value)}
                            />
                            <Input
                              placeholder="Valor (Ej. CMOS 4/3)"
                              value={esp.valor_espec}
                              onChange={(e) => actualizarEspecificacion(idx, 'valor_espec', e.target.value)}
                            />
                            <button
                              type="button"
                              onClick={() => eliminarEspecificacion(idx)}
                              title="Eliminar especificación"
                              style={deleteBtnStyle}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '10px',
                  padding: '12px 28px 20px 28px',
                }}
              >
                <Button variant="outline-dark" size="sm" type="button" disabled={guardando} onClick={() => setIsModalOpen(false)}>
                  Cancelar
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  type="button"
                  onClick={handleGuardar}
                  disabled={guardando}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    opacity: guardando ? 0.75 : 1,
                    cursor: guardando ? 'wait' : 'pointer',
                  }}
                >
                  {guardando && <Loader2 size={14} className="admin-spin" />}
                  {guardando ? 'Guardando...' : formData.id ? 'Guardar Cambios' : 'Crear Producto'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editorPrecio && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 2000,
          background: 'rgba(0,0,0,0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px'
        }}>
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Editar precio"
            onSubmit={guardarPrecio}
            style={{
              background: 'var(--white)',
              color: 'var(--color-dark)',
              padding: '24px',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '440px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}
          >
            <h3>Editar precio</h3>
            <strong>{editorPrecio.producto.nombre}</strong>

            <label>
              Variante (SKU)
              <select
                style={{ width: '100%', padding: '10px' }}
                value={editorPrecio.varianteId}
                disabled={guardandoPrecio}
                onChange={(e) => {
                  const variante = editorPrecio.producto.variantes.find(
                    v => String(v.id) === e.target.value
                  );

                  setEditorPrecio(prev => ({
                    ...prev,
                    varianteId: variante.id,
                    precio: String(variante.precio)
                  }));

                  setErrorPrecio('');
                }}
              >
                {editorPrecio.producto.variantes.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.sku}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Precio (L.)
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                disabled={guardandoPrecio}
                value={editorPrecio.precio}
                onChange={e => setEditorPrecio(prev => ({
                  ...prev,
                  precio: e.target.value
                }))}
              />
            </label>

            {errorPrecio && (
              <p role="alert" style={{ color: 'var(--color-danger)' }}>
                {errorPrecio}
              </p>
            )}

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '10px'
            }}>
              <Button
                type="button"
                variant="outline-dark"
                disabled={guardandoPrecio}
                onClick={() => setEditorPrecio(null)}
              >
                Cancelar
              </Button>

              <Button
                type="submit"
                variant="primary"
                disabled={guardandoPrecio || !editarPrecios}
              >
                {guardandoPrecio ? 'Guardando...' : 'Guardar precio'}
              </Button>
            </div>
          </form>
        </div>
      )}

</div>
  );
}
