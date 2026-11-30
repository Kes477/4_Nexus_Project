import React, { useEffect, useMemo, useState } from 'react';
import { DollarSign, Clock, TrendingUp, FileText, Download } from 'lucide-react';
import { Loader, Alert, Select, Tabs, Badge, Button } from '../../components/ui';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const LOCALE = 'es-HN';
const MONEDA = 'HNL';

const PERIODOS = [
  { key: 'semanal', label: 'Semanal' },
  { key: 'mensual', label: 'Mensual' },
  { key: 'anual', label: 'Anual' },
];

const KEYWORDS_TECNICO = [
  'reparac',
  'reparaci',
  'mantenim',
  'tecnico',
  'técnico',
  'diagnost',
  'diagnóst',
  'soldadur',
  'calibraci',
  'repuesto',
];

const esServicioDeVuelo = (registro) => {
  const texto = [registro?.categoria, registro?.referencia]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return !KEYWORDS_TECNICO.some((kw) => texto.includes(kw));
};

const formatMoney = (n) =>
  new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency: MONEDA,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0);

const parseLocalDate = (iso) => {
  if (!iso) return null;
  const soloFecha = String(iso).slice(0, 10);
  const d = new Date(`${soloFecha}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatDate = (iso) => {
  const d = parseLocalDate(iso);
  return d
    ? d.toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
};

const formatHoras = (n) => `${(Number(n) || 0).toFixed(1)} h`;

const formatCategoria = (cat) => {
  if (!cat || cat === 'TODAS') return 'Todos los servicios';
  return String(cat).replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
};

const rangoPeriodo = (key) => {
  const ahora = new Date();
  const desde = new Date(ahora);
  const hasta = new Date(ahora);

  if (key === 'semanal') {
    desde.setDate(ahora.getDate() - 6);
  } else if (key === 'mensual') {
    desde.setDate(1);
    hasta.setMonth(ahora.getMonth() + 1, 0);
  } else if (key === 'anual') {
    desde.setMonth(0, 1);
    hasta.setMonth(11, 31);
  }

  desde.setHours(0, 0, 0, 0);
  hasta.setHours(23, 59, 59, 999);
  return { desde, hasta };
};

export default function PilotoFacturacion() {
  const [periodo, setPeriodo] = useState('mensual');
  const [servicioActivo, setServicioActivo] = useState('TODAS');
  const [registros, setRegistros] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [exportando, setExportando] = useState(false);

  useEffect(() => {
    let activo = true;
    const fetchFacturacion = async () => {
      setCargando(true);
      setErrorMsg(null);
      try {
        const token = localStorage.getItem('access_token');
        const res = await fetch(`${API_URL}/pilotos/misiones/facturacion/`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          throw new Error(
            res.status === 403
              ? 'No tienes permiso para consultar la facturación.'
              : 'Error al cargar los datos de facturación.'
          );
        }

        const data = await res.json();
        const lista = Array.isArray(data) ? data : data.results ?? [];

        if (activo) {
          setRegistros(
            lista.filter(
              (r) =>
                (r.estado === 'COMPLETADA' || r.estado === undefined) &&
                esServicioDeVuelo(r)
            )
          );
        }
      } catch (err) {
        if (activo) setErrorMsg(err.message || 'No se pudo cargar la facturación.');
      } finally {
        if (activo) setCargando(false);
      }
    };

    fetchFacturacion();
    return () => {
      activo = false;
    };
  }, []);

  const resumenTotal = useMemo(() => {
    return {
      monto: registros.reduce((s, r) => s + (Number(r.monto) || 0), 0),
      horas: registros.reduce((s, r) => s + (Number(r.horas) || 0), 0),
      servicios: registros.length,
    };
  }, [registros]);

  const categoriasDisponibles = useMemo(() => {
    const cats = new Set(registros.map((r) => r.categoria).filter(Boolean));
    return ['TODAS', ...Array.from(cats)];
  }, [registros]);

  const registrosPorPeriodo = useMemo(() => {
    const { desde, hasta } = rangoPeriodo(periodo);
    return registros.filter((r) => {
      const f = parseLocalDate(r.fecha);
      return f && f >= desde && f <= hasta;
    });
  }, [registros, periodo]);

  const conteosPorCategoria = useMemo(() => {
    const counts = { TODAS: registrosPorPeriodo.length };
    for (const r of registrosPorPeriodo) {
      if (r.categoria) {
        counts[r.categoria] = (counts[r.categoria] || 0) + 1;
      }
    }
    return counts;
  }, [registrosPorPeriodo]);

  const tabLabels = useMemo(
    () =>
      categoriasDisponibles.map(
        (cat) => `${formatCategoria(cat)} (${conteosPorCategoria[cat] || 0})`
      ),
    [categoriasDisponibles, conteosPorCategoria]
  );

  const registrosFiltrados = useMemo(() => {
    return registrosPorPeriodo
      .filter((r) => servicioActivo === 'TODAS' || r.categoria === servicioActivo)
      .sort((a, b) => (parseLocalDate(b.fecha) || 0) - (parseLocalDate(a.fecha) || 0));
  }, [registrosPorPeriodo, servicioActivo]);

  const totalPeriodo = useMemo(
    () => registrosFiltrados.reduce((s, r) => s + (Number(r.monto) || 0), 0),
    [registrosFiltrados]
  );

  const tabIndex = categoriasDisponibles.indexOf(servicioActivo);

  const exportarPDF = async () => {
    if (registrosFiltrados.length === 0) {
      setErrorMsg('No hay registros para exportar con los filtros actuales.');
      return;
    }

    setExportando(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const token = localStorage.getItem('access_token');
      const params = new URLSearchParams();
      params.append('periodo', periodo);
      params.append('categoria', servicioActivo);

      const resp = await fetch(
        `${API_URL}/pilotos/misiones/facturacion/exportar-pdf/?${params.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!resp.ok) throw new Error('Error al generar el PDF');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = `facturacion_${new Date().toISOString().slice(0, 10)}.pdf`;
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

  return (
    <div style={{ padding: '24px 20px', backgroundColor: 'var(--bg-color)', minHeight: '100vh', fontFamily: "'Roboto', sans-serif" }}>
      <div className="section-container" style={{ maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>Facturación y Ganancias</h1>
            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>
              Consulta el historial total de tus ingresos por servicios de vuelo.
            </p>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={exportarPDF}
            disabled={exportando || registrosFiltrados.length === 0}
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
          {errorMsg && (
            <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
          )}
          {successMsg && (
            <Alert type="success" title="Listo" message={successMsg} onClose={() => setSuccessMsg(null)} />
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <div style={{ background: 'var(--white)', padding: '16px', borderRadius: '10px', border: '1px solid var(--light-gray)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Facturación Total</span>
              <DollarSign size={18} color="var(--color-primary)" />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--color-dark)' }}>{formatMoney(resumenTotal.monto)}</div>
          </div>

          <div style={{ background: 'var(--white)', padding: '16px', borderRadius: '10px', border: '1px solid var(--light-gray)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Horas Totales</span>
              <Clock size={18} color="var(--color-info)" />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--color-dark)' }}>{formatHoras(resumenTotal.horas)}</div>
          </div>

          <div style={{ background: 'var(--white)', padding: '16px', borderRadius: '10px', border: '1px solid var(--light-gray)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Servicios Completados</span>
              <TrendingUp size={18} color="var(--color-success)" />
            </div>
            <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--color-dark)' }}>{resumenTotal.servicios}</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', flexWrap: 'wrap', alignItems: 'center', backgroundColor: 'var(--white)', padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--light-gray)' }}>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <Tabs
              tabs={tabLabels}
              activeTab={tabIndex !== -1 ? tabIndex : 0}
              onChange={(index) => setServicioActivo(categoriasDisponibles[index])}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
            <span style={{ fontWeight: '600', color: 'var(--text-light)', fontSize: '12px' }}>Periodo:</span>
            <div style={{ width: '150px' }}>
              <Select
                options={PERIODOS.map((p) => ({ value: p.key, label: p.label }))}
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                variant="dark"
              />
            </div>
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--white)', borderRadius: '10px', border: '1px solid var(--light-gray)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
          {cargando ? (
            <Loader text="Cargando facturación..." />
          ) : registrosFiltrados.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-light)' }}>
              <FileText size={48} color="var(--light-gray)" style={{ marginBottom: '16px', opacity: 0.5 }} />
              <h3 style={{ color: 'var(--color-dark)', fontSize: '18px', marginBottom: '8px' }}>Sin ingresos en el periodo</h3>
              <p style={{ fontSize: '14px', margin: 0 }}>
                No se registraron servicios facturados de {formatCategoria(servicioActivo)} en el periodo {periodo}.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Fecha</th>
                    <th style={thStyle}>Cliente</th>
                    <th style={thStyle}>Servicio</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Horas</th>
                    <th style={{ ...thStyle, textAlign: 'right' }}>Monto</th>
                    <th style={{ ...thStyle, textAlign: 'center' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {registrosFiltrados.map((r) => (
                    <tr
                      key={r.id}
                      style={{ borderBottom: '1px solid var(--light-gray)', transition: 'background 0.2s' }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(4, 201, 166, 0.03)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <td style={tdStyle}>{formatDate(r.fecha)}</td>
                      <td style={tdStyle}>
                        <span style={{ fontWeight: '600', color: 'var(--color-dark)' }}>
                          {r.cliente || r.cliente_nombre || 'Sin especificar'}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <strong style={{ color: 'var(--color-dark)' }}>{formatCategoria(r.categoria)}</strong>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'right' }}>{formatHoras(r.horas)}</td>
                      <td style={{ ...tdStyle, textAlign: 'right', color: 'var(--color-primary)', fontWeight: 'bold' }}>{formatMoney(r.monto)}</td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <Badge text={r.estado || 'COMPLETADA'} color="success" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr style={{ backgroundColor: 'var(--bg-color)' }}>
                    <td colSpan={4} style={{ padding: '16px', textAlign: 'right', fontWeight: '800', color: 'var(--color-dark)' }}>
                      Total del periodo
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right', fontWeight: '900', color: 'var(--color-primary)', fontSize: '16px' }}>
                      {formatMoney(totalPeriodo)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}