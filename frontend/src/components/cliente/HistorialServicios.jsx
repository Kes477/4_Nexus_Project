import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, Download, FileText } from 'lucide-react';
import { Button, Badge, Alert, Loader, Tabs } from '../../components/ui';

const ESTADOS = {
  COMPLETADO: { label: 'Completado', color: 'success' },
  RECHAZADO: { label: 'Rechazado', color: 'danger' },
  CANCELADO: { label: 'Cancelado', color: 'dark' },
};

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'completados', label: 'Completados' },
  { id: 'cancelados', label: 'Cancelados/Rechazados' },
];

const FILTRO_A_ESTADOS = {
  todos: null,
  completados: ['COMPLETADO'],
  cancelados: ['RECHAZADO', 'CANCELADO'],
};

export default function HistorialServicios() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [historial, setHistorial] = useState([]);
  
  const [busqueda, setBusqueda] = useState('');
  const [filtroActivo, setFiltroActivo] = useState('todos');
  const [exportando, setExportando] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    let activo = true;
    
    const fetchHistorial = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        await new Promise(resolve => setTimeout(resolve, 800));

        const mockData = [
          { id: 'SRV-2026-015', type: 'Fumigación de Precisión', pilot: 'Javier Reyes', date: '2026-07-21T08:30:00', status: 'completed', location: 'Parcela 3 - Finca El Valle', duration: 0.75, area: '12 Hectáreas', dron: 'Agras T40' },
          { id: 'SRV-2026-014', type: 'Mapeo Multiespectral NDVI', pilot: 'María Gómez', date: '2026-07-18T09:15:00', status: 'completed', location: 'Sector Norte - Finca El Valle', duration: 0.5, area: '8 Hectáreas', dron: 'Mavic 3M' },
          { id: 'SRV-2026-013', type: 'Riego Focalizado', pilot: 'Roberto Varela', date: '2026-07-15T16:00:00', status: 'interrupted', location: 'Parcela 1 - Finca El Valle', duration: 0.33, area: '5 Hectáreas', dron: 'Agras T30' },
          { id: 'SRV-2026-012', type: 'Transporte de Insumos', pilot: 'Sofía Reyes', date: '2026-07-10T11:00:00', status: 'completed', location: 'Bodega Central a Parcela 4', duration: 0.25, area: '15 kg', dron: 'FlyCart 30' },
          { id: 'SRV-2026-011', type: 'Fumigación de Precisión', pilot: 'Carlos Mendoza', date: '2026-07-05T07:00:00', status: 'failed', location: 'Parcela 2 - Finca El Valle', duration: 0, area: '0 Hectáreas', dron: 'Agras T40' },
          { id: 'SRV-2026-010', type: 'Mapeo Topográfico 3D', pilot: 'María Gómez', date: '2026-06-28T10:30:00', status: 'completed', location: 'Límites de la Finca', duration: 1.5, area: '50 Hectáreas', dron: 'Matrice 350 RTK' },
        ];

        const normalizados = mockData
          .filter(m => ['completed', 'interrupted', 'failed'].includes(m.status))
          .map(m => {
            let estadoFinal = 'COMPLETADO';
            if (m.status === 'interrupted') estadoFinal = 'CANCELADO';
            if (m.status === 'failed') estadoFinal = 'RECHAZADO';

            return {
              id: m.id,
              codigo: m.id,
              fecha: m.date,
              ubicacion: m.location,
              piloto: m.pilot,
              servicio: m.type,
              dron: m.dron,
              duracion: m.duration,
              area: m.area,
              estado: estadoFinal,
            };
          });

        if (activo) setHistorial(normalizados);
      } catch (err) {
        if (activo) setErrorMsg(err.message || 'No se pudo cargar el historial.');
      } finally {
        if (activo) setLoading(false);
      }
    };

    fetchHistorial();
    return () => { activo = false; };
  }, []);

  const historialFiltrado = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const estadosPermitidos = FILTRO_A_ESTADOS[filtroActivo];

    return historial.filter((h) => {
      const cumpleEstado = !estadosPermitidos || estadosPermitidos.includes(h.estado);
      if (!cumpleEstado) return false;
      if (!term) return true;

      const haystack = [h.codigo, h.ubicacion, h.piloto, h.servicio, h.dron]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [historial, busqueda, filtroActivo]);

  const conteosTabs = useMemo(() => {
    const term = busqueda.trim().toLowerCase();
    const base = historial.filter((h) => {
      if (!term) return true;
      const haystack = [h.codigo, h.ubicacion, h.piloto, h.servicio, h.dron]
        .filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(term);
    });
    const result = {};
    for (const f of FILTROS) {
      const estados = FILTRO_A_ESTADOS[f.id];
      result[f.id] = estados
        ? base.filter(h => estados.includes(h.estado)).length
        : base.length;
    }
    return result;
  }, [historial, busqueda]);

  const tabLabels = useMemo(
    () =>
      FILTROS.map((f) => {
        const c = conteosTabs[f.id] || 0;
        return c > 0 ? `${f.label} (${c})` : f.label;
      }),
    [conteosTabs]
  );

  const limpiarBusqueda = () => {
    setBusqueda('');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  const formatearFecha = (fecha) => {
    if (!fecha) return '—';
    try {
      return new Date(fecha).toLocaleDateString('es-HN', {
        year: 'numeric', month: 'short', day: '2-digit'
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
    if (historialFiltrado.length === 0) {
      setErrorMsg('No hay registros para exportar con los filtros actuales.');
      return;
    }

    setExportando(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      setSuccessMsg('PDF generado y descargado correctamente.');
    } catch {
      setErrorMsg('No se pudo generar el PDF. Intenta de nuevo.');
    } finally {
      setExportando(false);
    }
  };

  const cardStyle = {
    backgroundColor: 'var(--white)',
    border: '1px solid var(--light-gray)',
    borderRadius: '12px',
    boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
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
  };

  const tdStyle = {
    padding: '16px',
    fontSize: '13px',
    color: 'var(--color-dark)',
    borderBottom: '1px solid var(--light-gray)',
    verticalAlign: 'middle',
  };

  const tabIndex = FILTROS.findIndex(f => f.id === filtroActivo);

  return (
    <div style={{
      width: '100%',
      minHeight: '100vh',
      padding: '32px 24px',
      boxSizing: 'border-box',
      backgroundColor: 'var(--bg-color)',
      fontFamily: "'Roboto', sans-serif",
    }}>
      <div className="section-container" style={{ maxWidth: '1300px', margin: '0 auto' }}>
        
        {/* Encabezado Compacto */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px', marginBottom: '24px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>Historial de Servicios</h1>
            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>
              Consulta y exporta el registro de tus operaciones completadas, canceladas o rechazadas.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={exportarPDF}
            disabled={exportando || historialFiltrado.length === 0}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            {exportando ? (
              <>
                <i className="fas fa-circle-notch fa-spin"></i> Generando...
              </>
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

        {/* Barra de Filtros y Búsqueda */}
        <div style={{ ...cardStyle, padding: '20px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ position: 'relative', flex: '1 1 320px', minWidth: '240px' }}>
              <div style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)', zIndex: 1 }}>
                <Search size={18} />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por código, ubicación, piloto o servicio..."
                style={{
                  width: '100%',
                  padding: '12px 40px 12px 44px',
                  borderRadius: '8px',
                  border: '1px solid var(--light-gray)',
                  fontSize: '14px',
                  color: 'var(--color-dark)',
                  backgroundColor: 'var(--bg-color)',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border 0.2s'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--light-gray)'}
              />
              {busqueda && (
                <button
                  type="button"
                  onClick={limpiarBusqueda}
                  style={{
                    position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <X size={18} />
                </button>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <Tabs 
              tabs={tabLabels} 
              activeTab={tabIndex !== -1 ? tabIndex : 0} 
              onChange={(index) => setFiltroActivo(FILTROS[index].id)} 
            />
          </div>
        </div>

        {/* Tabla de Historial */}
        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          {loading ? (
            <Loader text="Cargando historial de servicios..." />
          ) : historialFiltrado.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center' }}>
              <FileText size={48} color="var(--text-light)" style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--color-dark)' }}>
                No se encontraron registros
              </h3>
              <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: 'var(--text-light)' }}>
                {busqueda.trim() || filtroActivo !== 'todos'
                  ? 'Ajusta la búsqueda o los filtros para ver resultados.'
                  : 'Aún no tienes un historial de servicios registrado.'}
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
                    <th style={thStyle}>Código / Fecha</th>
                    <th style={thStyle}>Ubicación</th>
                    <th style={thStyle}>Piloto Asignado</th>
                    <th style={thStyle}>Servicio</th>
                    <th style={thStyle}>Dron / Métricas</th>
                    <th style={thStyle}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {historialFiltrado.map((h) => {
                    const estadoInfo = ESTADOS[h.estado] || { label: h.estado, color: 'dark' };
                    const duracionFormateada = formatearDuracion(h.duracion);
                    const metricasTexto = duracionFormateada && h.area
                      ? `${duracionFormateada} (${h.area})`
                      : (duracionFormateada || h.area || null);
                    
                    return (
                      <tr 
                        key={h.id} 
                        style={{ transition: 'background 0.2s' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(4, 201, 166, 0.03)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <td style={tdStyle}>
                          <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--color-primary)' }}>{h.codigo}</div>
                          <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '4px' }}>
                            {formatearFecha(h.fecha)}
                          </div>
                        </td>
                        
                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{h.ubicacion}</div>
                        </td>

                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{h.piloto}</div>
                        </td>
                        
                        <td style={tdStyle}>
                          <div style={{ fontWeight: '700', fontSize: '13px' }}>{h.servicio}</div>
                        </td>
                        
                        <td style={tdStyle}>
                          <div style={{ fontWeight: '600', fontSize: '13px' }}>{h.dron}</div>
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

          {/* Footer de la tabla */}
          <div style={{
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
            fontWeight: '600'
          }}>
            <span>
              Mostrando <strong style={{ color: 'var(--color-dark)' }}>{historialFiltrado.length}</strong> de {historial.length} servicios
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              {busqueda.trim() && <span>Búsqueda: "{busqueda.trim()}"</span>}
              {busqueda.trim() && filtroActivo !== 'todos' && <span>·</span>}
              {filtroActivo !== 'todos' && <span>Filtro: {FILTROS.find((f) => f.id === filtroActivo)?.label}</span>}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}