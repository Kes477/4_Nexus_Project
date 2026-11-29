import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, Download, FileText, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { Button, Badge, Alert, Loader, Tabs } from '../../components/ui';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const ESTADOS = {
  EN_CURSO: { label: 'En curso', color: 'primary', prioridad: 1 },
  ACEPTADA: { label: 'Aceptada', color: 'info', prioridad: 2 },
  PENDIENTE: { label: 'Pendiente', color: 'warning', prioridad: 3 },
  COMPLETADA: { label: 'Completada', color: 'success', prioridad: 4 },
  RECHAZADA: { label: 'Rechazada', color: 'danger', prioridad: 5 },
  CANCELADA: { label: 'Cancelada', color: 'dark', prioridad: 6 },
};

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'EN_CURSO', label: 'En curso' },
  { id: 'ACEPTADA', label: 'Aceptada' },
  { id: 'PENDIENTE', label: 'Pendiente' },
  { id: 'COMPLETADA', label: 'Completada' },
  { id: 'RECHAZADA', label: 'Rechazada' },
  { id: 'CANCELADA', label: 'Cancelada' },
];

export default function PilotoBitacora() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [vuelos, setVuelos] = useState([]);

  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState('todos');
  const [ordenActivo, setOrdenActivo] = useState('estado_asc');
  const [exportando, setExportando] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    let activo = true;
    const fetchBitacora = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const token = localStorage.getItem('access_token');
        if (!token) throw new Error('No hay sesión activa');

        const params = new URLSearchParams();
        if (ordenActivo) {
          params.append('orden', ordenActivo);
        }

        const res = await fetch(`${API_URL}/pilotos/misiones/?${params.toString()}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          throw new Error('Error al cargar la bitácora de vuelos.');
        }

        const data = await res.json();
        const lista = Array.isArray(data) ? data : data.results ?? [];

        const normalizados = lista.map((m) => {
          const nombreCliente = m.cliente_nombre || m.cliente;
          const clienteFinal =
            !nombreCliente ||
            String(nombreCliente).trim() === '' ||
            String(nombreCliente).toLowerCase() === 'uso personal'
              ? 'Uso Personal'
              : nombreCliente;

          let duracion = null;
          if (m.duracion_horas != null) {
            duracion = Number(m.duracion_horas);
          } else if (m.fecha_creacion && m.fecha_cierre) {
            const inicio = new Date(m.fecha_creacion);
            const fin = new Date(m.fecha_cierre);
            const diffHoras = (fin - inicio) / (1000 * 60 * 60);
            if (diffHoras > 0) duracion = diffHoras;
          }

          const servicioFormateado = m.categoria
            ? m.categoria.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
            : '—';

          return {
            id: m.id,
            codigo: `MIS-${String(m.id).padStart(4, '0')}`,
            fecha: m.fecha_programada || m.fecha_creacion || null,
            ubicacion: m.ubicacion || '—',
            cliente: clienteFinal,
            servicio: servicioFormateado,
            dron: m.dron_asignado || '—',
            duracion,
            area: m.area_size || null,
            estado: m.estado || 'PENDIENTE',
          };
        });

        if (activo) setVuelos(normalizados);
      } catch (err) {
        if (activo) setErrorMsg(err.message || 'No se pudo cargar la bitácora.');
      } finally {
        if (activo) setLoading(false);
      }
    };

    fetchBitacora();
    return () => {
      activo = false;
    };
  }, [ordenActivo]);

  const vuelosFiltrados = useMemo(() => {
    const term = busqueda.trim().toLowerCase();

    return vuelos.filter((v) => {
      const cumpleEstado = filtroActivo === 'todos' || v.estado === filtroActivo;
      if (!cumpleEstado) return false;
      if (!term) return true;

      const haystack = [v.codigo, v.ubicacion, v.cliente, v.servicio, v.dron]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [vuelos, busqueda, filtroActivo]);

  const conteosTabs = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const base = vuelos.filter((v) => {
      if (!term) return true;
      const haystack = [v.codigo, v.ubicacion, v.cliente, v.servicio, v.dron]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    });
    const result = {};
    for (const f of FILTROS) {
      result[f.id] = f.id === 'todos' ? base.length : base.filter((v) => v.estado === f.id).length;
    }
    return result;
  }, [vuelos, busqueda]);

  const tabLabels = useMemo(
    () =>
      FILTROS.map((f) => {
        const c = conteosTabs[f.id] || 0;
        return c > 0 ? `${f.label} (${c})` : f.label;
      }),
    [conteosTabs]
  );

  const toggleOrdenColumna = (campo) => {
    setOrdenActivo((prev) => {
      if (prev === `${campo}_asc`) return `${campo}_desc`;
      return `${campo}_asc`;
    });
  };

  const renderSortIcon = (campo) => {
    if (ordenActivo === `${campo}_asc`) return <ArrowUp size={13} />;
    if (ordenActivo === `${campo}_desc`) return <ArrowDown size={13} />;
    return <ArrowUpDown size={13} style={{ opacity: 0.4 }} />;
  };

  const limpiarBusqueda = () => {
    setBusqueda('');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '—';
    try {
      return new Date(fecha).toLocaleDateString('es-HN', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      });
    } catch {
      return fecha;
    }
  };

  const formatearDuracion = (horas) => {
    if (horas == null || isNaN(horas)) return null;
    const h = Math.floor(horas);
    const m = Math.round((horas - h) * 60);
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} h`;
    return `${h} h ${m} min`;
  };

  const exportarPDF = async () => {
    if (vuelosFiltrados.length === 0) {
      setErrorMsg('No hay registros para exportar con los filtros actuales.');
      return;
    }

    setExportando(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem('access_token');
      const params = new URLSearchParams();
      if (busqueda.trim()) params.append('busqueda', busqueda.trim());
      params.append('filtro', filtroActivo);
      if (ordenActivo) params.append('orden', ordenActivo);

      const resp = await fetch(
        `${API_URL}/pilotos/misiones/exportar-pdf/?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!resp.ok) throw new Error('Error al generar el PDF');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `bitacora_${new Date().toISOString().slice(0, 10)}.pdf`;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);

      setSuccessMsg('PDF generado y descargado correctamente.');
    } catch (error) {
      console.error(error);
      setErrorMsg('No se pudo generar el PDF. Intenta de nuevo.');
    } finally {
      setExportando(false);
    }
  };

  const cardStyle = {
    backgroundColor: 'var(--white)',
    border: '1px solid var(--light-gray)',
    borderRadius: '10px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
  };

  const thStyle = {
    textAlign: 'left',
    padding: '14px 16px',
    fontSize: '11px',
    fontWeight: '800',
    color: 'var(--text-light)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    borderBottom: '2px solid var(--light-gray)',
    backgroundColor: 'var(--bg-color)',
    whiteSpace: 'nowrap',
    cursor: 'pointer',
    userSelect: 'none',
  };

  const tdStyle = {
    padding: '16px',
    fontSize: '13px',
    color: 'var(--color-dark)',
    borderBottom: '1px solid var(--light-gray)',
    verticalAlign: 'middle',
  };

  const tabIndex = FILTROS.findIndex((f) => f.id === filtroActivo);

  return (
    <div
      style={{
        width: '100%',
        minHeight: '100vh',
        padding: '24px 20px',
        boxSizing: 'border-box',
        backgroundColor: 'var(--bg-color)',
        fontFamily: "'Roboto', sans-serif",
      }}
    >
      <div className="section-container" style={{ maxWidth: '1300px', margin: '0 auto' }}>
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
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>
              Bitácora de Vuelos
            </h1>
            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>
              Consulta, filtra y exporta tus operaciones registradas.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={exportarPDF}
            disabled={exportando || vuelosFiltrados.length === 0}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {exportando ? (
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <i className="fas fa-circle-notch fa-spin"></i> Generando...
              </span>
            ) : (
              <>
                <Download size={14} /> Exportar PDF
              </>
            )}
          </Button>
        </div>

        <div style={{ marginBottom: '20px' }}>
          {errorMsg && <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />}
          {successMsg && <Alert type="success" title="Listo" message={successMsg} onClose={() => setSuccessMsg(null)} />}
        </div>

        <div
          style={{
            ...cardStyle,
            padding: '12px 16px',
            marginBottom: '24px',
            display: 'flex',
            gap: '16px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <Tabs
            tabs={tabLabels}
            activeTab={tabIndex !== -1 ? tabIndex : 0}
            onChange={(index) => setFiltroActivo(FILTROS[index].id)}
          />

          <div style={{ flex: 1, minWidth: '240px', marginLeft: 'auto', position: 'relative' }}>
            <div
              style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-light)',
                zIndex: 1,
              }}
            >
              <Search size={18} />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por código, ubicación, cliente o servicio..."
              style={{
                width: '100%',
                padding: '10px 40px 10px 44px',
                borderRadius: '8px',
                border: '1px solid var(--light-gray)',
                fontSize: '13px',
                color: 'var(--color-dark)',
                backgroundColor: 'var(--bg-color)',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border 0.2s',
              }}
              onFocus={(e) => (e.target.style.borderColor = 'var(--color-primary)')}
              onBlur={(e) => (e.target.style.borderColor = 'var(--light-gray)')}
            />
            {busqueda && (
              <button
                type="button"
                onClick={limpiarBusqueda}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-light)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} />
              </button>
            )}
          </div>
        </div>

        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          {loading ? (
            <Loader text="Cargando bitácora de vuelos..." />
          ) : vuelosFiltrados.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center' }}>
              <FileText size={48} color="var(--text-light)" style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--color-dark)' }}>
                No se encontraron vuelos
              </h3>
              <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: 'var(--text-light)' }}>
                {busqueda.trim() || filtroActivo !== 'todos'
                  ? 'Ajusta la búsqueda o los filtros para ver resultados.'
                  : 'Aún no tienes vuelos registrados en tu bitácora.'}
              </p>
              {(busqueda.trim() || filtroActivo !== 'todos') && (
                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '12px' }}>
                  {busqueda.trim() && (
                    <Button variant="outline-dark" size="sm" onClick={limpiarBusqueda}>
                      <X size={14} style={{ marginRight: '6px' }} /> Limpiar búsqueda
                    </Button>
                  )}
                  {filtroActivo !== 'todos' && (
                    <Button variant="outline-dark" size="sm" onClick={() => setFiltroActivo('todos')}>
                      Ver todos
                    </Button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('fecha')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Código / Fecha {renderSortIcon('fecha')}
                      </span>
                    </th>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('ubicacion')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Ubicación {renderSortIcon('ubicacion')}
                      </span>
                    </th>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('cliente')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Cliente {renderSortIcon('cliente')}
                      </span>
                    </th>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('servicio')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Servicio {renderSortIcon('servicio')}
                      </span>
                    </th>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('dron')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Dron / Métricas {renderSortIcon('dron')}
                      </span>
                    </th>
                    <th style={thStyle} onClick={() => toggleOrdenColumna('estado')}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        Estado {renderSortIcon('estado')}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vuelosFiltrados.map((v) => {
                    const estadoInfo = ESTADOS[v.estado] || { label: v.estado, color: 'dark' };
                    const duracionFormateada = formatearDuracion(v.duracion);
                    const metricasTexto =
                      duracionFormateada && v.area
                        ? `${duracionFormateada} (${v.area})`
                        : duracionFormateada || v.area || null;
                    return (
                      <tr
                        key={v.id}
                        style={{ transition: 'background 0.2s' }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(4, 201, 166, 0.03)')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <td style={tdStyle}>
                          <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--color-primary)' }}>
                            {v.codigo}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>
                            {formatearFecha(v.fecha)}
                          </div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{v.ubicacion}</div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{v.cliente}</div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ fontWeight: '700', fontSize: '13px' }}>{v.servicio}</div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{v.dron}</div>
                          {metricasTexto && (
                            <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>
                              {metricasTexto}
                            </div>
                          )}
                        </td>

                        <td style={tdStyle}>
                          <Badge text={estadoInfo.label} color={estadoInfo.color} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div
            style={{
              padding: '16px 20px',
              borderTop: '1px solid var(--light-gray)',
              backgroundColor: 'var(--bg-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
              fontSize: '13px',
              color: 'var(--text-light)',
              fontWeight: '600',
            }}
          >
            <span>
              Mostrando <strong style={{ color: 'var(--color-dark)' }}>{vuelosFiltrados.length}</strong> de{' '}
              {vuelos.length} vuelos
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              {busqueda.trim() && <span>Búsqueda: "{busqueda.trim()}"</span>}
              {busqueda.trim() && filtroActivo !== 'todos' && <span>·</span>}
              {filtroActivo !== 'todos' && (
                <span>Filtro: {FILTROS.find((f) => f.id === filtroActivo)?.label}</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}