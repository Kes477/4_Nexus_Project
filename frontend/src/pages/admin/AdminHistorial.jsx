import { PERMISOS } from '../../config/permisos';
import { useSesion } from '../../hooks/useSesion';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, X, Download, FileText, Eye, Calendar, User, ShieldAlert, Layers, Shield, Activity, } from 'lucide-react';

import { Button, Badge, Modal, SectionHeading, Loader, Alert, Tabs, } from '../../components/ui';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const ESTADO_BADGE = {
  COMPLETADO: { label: 'Completado', color: 'success' },
  PENDIENTE: { label: 'Pendiente', color: 'warning' },
  CANCELADO: { label: 'Cancelado', color: 'danger' },
};

const SEVERIDAD_COLOR = {
  Baja: 'success',
  Media: 'warning',
  Alta: 'danger',
  Crítico: 'danger',
  Critico: 'danger',
};

const FILTROS = [
  { id: 'all', label: 'Todos' },
  { id: 'COMPLETADO', label: 'Completados' },
  { id: 'PENDIENTE', label: 'Pendientes' },
  { id: 'CANCELADO', label: 'Cancelados/Rechazados' },
];

const FILTRO_A_ESTADO = {
  all: null,
  COMPLETADO: 'COMPLETADO',
  PENDIENTE: 'PENDIENTE',
  CANCELADO: 'CANCELADO',
};

const tieneDato = (valor) => {
  if (valor === null || valor === undefined) return false;
  const s = String(valor).trim().toLowerCase();
  return (
    s !== '' &&
    s !== '—' &&
    s !== '-' &&
    s !== 'n/a' &&
    s !== 'no registrada' &&
    s !== 'no registrado'
  );
};

const capitalizarTipo = (tipo) =>
  String(tipo || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());

function InfoCard({ icon, label, value }) {
  return (
    <div style={{
      padding: '14px 16px',
      backgroundColor: 'var(--bg-color)',
      borderRadius: '8px',
      border: '1px solid var(--light-gray)',
      height: '100%',
      boxSizing: 'border-box'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
        {icon}
        <span style={{
          fontSize: '11px',
          fontWeight: '700',
          color: 'var(--text-light)',
          textTransform: 'uppercase',
          letterSpacing: '0.5px',
        }}>
          {label}
        </span>
      </div>
      <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--color-dark)', wordBreak: 'break-word' }}>
        {value}
      </div>
    </div>
  );
}

function DetalleParrafo({ texto }) {
  if (!texto) return <span style={{ color: 'var(--color-dark)' }}>Sin detalle adicional.</span>;

  const partes = texto.split('. ').filter(Boolean);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '4px' }}>
      {partes.map((parte, idx) => {
        const textoLimpio = parte.endsWith('.') ? parte : `${parte}.`;
        const colonIndex = textoLimpio.indexOf(':');

        if (colonIndex !== -1) {
          const key = textoLimpio.substring(0, colonIndex + 1);
          const val = textoLimpio.substring(colonIndex + 1);
          return (
            <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
              <div style={{
                marginTop: '7px',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: 'var(--text-light)', // Se ajustó al tema oscuro
                flexShrink: 0,
              }} />
              <span style={{ lineHeight: 1.5, color: 'var(--color-dark)' }}>
                <strong style={{ color: 'var(--color-dark)', marginRight: '4px' }}>{key}</strong>
                {val.trim()}
              </span>
            </div>
          );
        }

        return (
          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <div style={{
              marginTop: '7px',
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--text-light)',
              flexShrink: 0,
            }} />
            <span style={{ lineHeight: 1.5, color: 'var(--color-dark)' }}>
              {textoLimpio}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminHistorial() {
    const { tienePermiso } = useSesion();
    const puedeExportar = tienePermiso(PERMISOS.EXPORTAR_HISTORIAL);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedLog, setSelectedLog] = useState(null);

  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [formatoExportando, setFormatoExportando] = useState(null);

  const searchInputRef = useRef(null);

  useEffect(() => {
    let activo = true;

    const cargarBitacora = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${API_URL}/gestion/auditoria/`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          throw new Error(
            res.status === 403
              ? 'No tienes permisos de administrador para ver esta bitácora.'
              : 'Error al cargar la bitácora de auditoría.'
          );
        }

        const data = await res.json();
        if (activo) setLogs(Array.isArray(data) ? data : data.results ?? []);
      } catch (err) {
        if (activo) setErrorMsg(err.message || 'No se pudo cargar la bitácora.');
      } finally {
        if (activo) setLoading(false);
      }
    };

    cargarBitacora();
    return () => { activo = false; };
  }, []);

  const filteredLogs = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const estadoFiltro = FILTRO_A_ESTADO[statusFilter];

    return logs.filter((log) => {
      const cumpleEstado = !estadoFiltro || log.status === estadoFiltro;
      if (!cumpleEstado) return false;
      if (!term) return true;

      return (
        String(log.id || '').toLowerCase().includes(term) ||
        String(log.targetModule || '').toLowerCase().includes(term) ||
        String(log.responsible || '').toLowerCase().includes(term) ||
        String(log.action || '').toLowerCase().includes(term) ||
        String(log.actionDetails || '').toLowerCase().includes(term)
      );
    });
  }, [logs, searchQuery, statusFilter]);

  const conteosTabs = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    const base = logs.filter((log) => {
      if (!term) return true;
      return (
        String(log.id || '').toLowerCase().includes(term) ||
        String(log.targetModule || '').toLowerCase().includes(term) ||
        String(log.responsible || '').toLowerCase().includes(term) ||
        String(log.action || '').toLowerCase().includes(term) ||
        String(log.actionDetails || '').toLowerCase().includes(term)
      );
    });
    const result = {};
    for (const f of FILTROS) {
      const estado = FILTRO_A_ESTADO[f.id];
      result[f.id] = estado
        ? base.filter(log => log.status === estado).length
        : base.length;
    }
    return result;
  }, [logs, searchQuery]);

  const tabLabels = useMemo(
    () =>
      FILTROS.map((f) => {
        const c = conteosTabs[f.id] || 0;
        return c > 0 ? `${f.label} (${c})` : f.label;
      }),
    [conteosTabs]
  );

  const limpiarBusqueda = () => {
    setSearchQuery('');
    if (searchInputRef.current) searchInputRef.current.focus();
  };

  const getStatusBadge = (status) => {
    const info = ESTADO_BADGE[status] || { label: status, color: 'dark' };
    return <Badge text={info.label} color={info.color} />;
  };

  const exportar = async (formato) => {
        if (!puedeExportar) return;
    if (filteredLogs.length === 0) {
      setErrorMsg('No hay registros para exportar con los filtros actuales.');
      return;
    }

    setFormatoExportando(formato);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem('access_token');
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('estado', statusFilter);
      if (searchQuery.trim()) params.append('busqueda', searchQuery.trim());

      const ruta = formato === 'csv' ? 'exportar-csv' : 'exportar-pdf';
      const ext = formato === 'csv' ? 'csv' : 'pdf';

      const resp = await fetch(
        `${API_URL}/gestion/auditoria/${ruta}/?${params.toString()}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (!resp.ok) throw new Error('Error al generar el reporte.');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `bitacora_auditoria_${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);

      setSuccessMsg(`Reporte ${ext.toUpperCase()} generado correctamente.`);
    } catch (err) {
      console.error(err);
      setErrorMsg('No se pudo exportar el reporte.');
    } finally {
      setFormatoExportando(null);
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

  const tabIndex = FILTROS.findIndex(f => f.id === statusFilter);
  const ocupado = formatoExportando !== null;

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

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '20px',
          marginBottom: '24px',
        }}>
          <SectionHeading
            title="Panel de Auditoría"
            description="Registro de eventos administrativos del sistema: usuarios, solicitudes, misiones y seguridad."
          />

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <Badge
              text={`${filteredLogs.length} de ${logs.length} registros`}
              color="primary"
            />
            <Button
              variant="primary"
              size="sm"
              onClick={() => exportar('csv')}
              disabled={!puedeExportar || ocupado || filteredLogs.length === 0}
            >
              {formatoExportando === 'csv' ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-circle-notch fa-spin"></i> Generando...
                </span>
              ) : (
                <>
                  <FileText size={14} style={{ marginRight: '6px' }} /> Exportar CSV
                </>
              )}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => exportar('pdf')}
              disabled={!puedeExportar || ocupado || filteredLogs.length === 0}
            >
              {formatoExportando === 'pdf' ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <i className="fas fa-circle-notch fa-spin"></i> Generando...
                </span>
              ) : (
                <>
                  <Download size={14} style={{ marginRight: '6px' }} /> Exportar PDF
                </>
              )}
            </Button>
          </div>
        </div>

        <div style={{ marginBottom: '20px' }}>
          {errorMsg && (
            <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
          )}
          {successMsg && (
            <Alert type="success" title="Listo" message={successMsg} onClose={() => setSuccessMsg(null)} />
          )}
        </div>

        <div style={{ ...cardStyle, padding: '20px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ position: 'relative', flex: '1 1 320px', minWidth: '240px' }}>
              <div style={{
                position: 'absolute',
                left: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-light)',
                zIndex: 1,
              }}>
                <Search size={18} />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por ID, módulo, responsable o acción..."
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
                  transition: 'border 0.2s',
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--color-primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--light-gray)'}
              />
              {searchQuery && (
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

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <Tabs
              tabs={tabLabels}
              activeTab={tabIndex !== -1 ? tabIndex : 0}
              onChange={(index) => setStatusFilter(FILTROS[index].id)}
            />
          </div>
        </div>

        <div style={{ ...cardStyle, overflow: 'hidden' }}>
          {loading ? (
            <Loader text="Cargando bitácora de auditoría..." />
          ) : filteredLogs.length === 0 ? (
            <div style={{ padding: '60px 20px', textAlign: 'center' }}>
              <FileText size={48} color="var(--text-light)" style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: 'var(--color-dark)' }}>
                No se encontraron registros
              </h3>
              <p style={{ margin: '8px 0 0 0', fontSize: '14px', color: 'var(--text-light)' }}>
                {searchQuery.trim() || statusFilter !== 'all'
                  ? 'Ajusta la búsqueda o los filtros para ver resultados.'
                  : 'Aún no hay eventos registrados en la bitácora.'}
              </p>
              {(searchQuery.trim() || statusFilter !== 'all') && (
                <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '12px' }}>
                  {searchQuery.trim() && (
                    <Button variant="outline-dark" size="sm" onClick={limpiarBusqueda}>
                      <X size={14} style={{ marginRight: '6px' }} /> Limpiar búsqueda
                    </Button>
                  )}
                  {statusFilter !== 'all' && (
                    <Button variant="outline-dark" size="sm" onClick={() => setStatusFilter('all')}>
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
                    <th style={thStyle}>ID / Fecha</th>
                    <th style={thStyle}>Módulo Afectado</th>
                    <th style={thStyle}>Responsable</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>Estado</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.map((log) => (
                    <tr
                      key={log.id}
                      style={{ transition: 'background 0.2s', cursor: 'pointer' }}
                      onClick={() => setSelectedLog(log)}
                      onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(4, 201, 166, 0.03)'}
                      onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <td style={tdStyle}>
                        <div style={{ fontWeight: '800', fontSize: '14px', color: 'var(--color-primary)' }}>
                          {log.id}
                        </div>
                        <div style={{
                          fontSize: '12px',
                          color: 'var(--text-light)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          marginTop: '4px',
                        }}>
                          <Calendar size={12} /> {log.date}
                        </div>
                      </td>
                      <td style={{ ...tdStyle, fontWeight: '700' }}>{log.targetModule}</td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <User size={14} color="var(--text-light)" /> {log.responsible}
                        </div>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        {getStatusBadge(log.status)}
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <Button variant="outline-dark" size="sm">
                          <Eye size={14} style={{ marginRight: '6px' }} /> Ver Detalle
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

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
            fontWeight: '600',
          }}>
            <span>
              Mostrando <strong style={{ color: 'var(--color-dark)' }}>{filteredLogs.length}</strong> de {logs.length} eventos
            </span>
            <div style={{ display: 'flex', gap: '8px' }}>
              {searchQuery.trim() && <span>Búsqueda: "{searchQuery.trim()}"</span>}
              {searchQuery.trim() && statusFilter !== 'all' && <span>·</span>}
              {statusFilter !== 'all' && (
                <span>Filtro: {FILTROS.find((f) => f.id === statusFilter)?.label}</span>
              )}
            </div>
          </div>
        </div>

      </div>

      <Modal
        isOpen={!!selectedLog}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? `Detalle de Bitácora: ${selectedLog.id}` : ''}
        maxWidth="850px"
        style={{ maxWidth: '850px', width: '95%' }}
      >
        {selectedLog && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontSize: '14px' }}>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
              {getStatusBadge(selectedLog.status)}
              {tieneDato(selectedLog.securityLevel) && (
                <Badge
                  text={`Seguridad: ${selectedLog.securityLevel}`}
                  color={SEVERIDAD_COLOR[selectedLog.securityLevel] || 'dark'}
                />
              )}
              {tieneDato(selectedLog.tipo) && (
                <Badge text={capitalizarTipo(selectedLog.tipo)} color="dark" />
              )}
            </div>

            <div style={{
              padding: '14px 16px',
              backgroundColor: 'var(--bg-color)',
              border: '1px solid var(--light-gray)',
              borderRadius: '8px',
            }}>
              <h4 style={{
                margin: '0 0 8px 0',
                fontSize: '13px',
                fontWeight: '800',
                color: 'var(--color-dark)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
              }}>
                <ShieldAlert size={16} /> {selectedLog.action || 'Evento registrado'}
              </h4>
              <DetalleParrafo texto={selectedLog.actionDetails} />
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '12px',
            }}>
              <div style={{ gridColumn: 'span 1' }}>
                {tieneDato(selectedLog.targetModule) && (
                  <InfoCard
                    icon={<Layers size={14} color="var(--text-light)" />}
                    label="Módulo afectado"
                    value={selectedLog.targetModule}
                  />
                )}
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                {tieneDato(selectedLog.responsible) && (
                  <InfoCard
                    icon={<User size={14} color="var(--text-light)" />}
                    label="Responsable"
                    value={selectedLog.responsible}
                  />
                )}
              </div>

              <div style={{ gridColumn: 'span 1' }}>
                {tieneDato(selectedLog.date) && (
                  <InfoCard
                    icon={<Calendar size={14} color="var(--text-light)" />}
                    label="Fecha del evento"
                    value={selectedLog.date}
                  />
                )}
              </div>

              <div style={{ gridColumn: 'span 1' }}>
                {tieneDato(selectedLog.affectedCount) && (
                  <InfoCard
                    icon={<Activity size={14} color="var(--text-light)" />}
                    label="Alcance"
                    value={selectedLog.affectedCount}
                  />
                )}
              </div>

              <div style={{ gridColumn: 'span 1' }}>
                {tieneDato(selectedLog.securityLevel) && (
                  <InfoCard
                    icon={<Shield size={14} color="var(--text-light)" />}
                    label="Nivel de seguridad"
                    value={selectedLog.securityLevel}
                  />
                )}
              </div>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              marginTop: '4px',
            }}>
              <Button variant="primary" size="sm" onClick={() => setSelectedLog(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
