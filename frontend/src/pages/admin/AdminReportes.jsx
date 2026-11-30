import { PERMISOS } from '../../config/permisos';
import { useSesion } from '../../hooks/useSesion';
import { useEffect, useState } from 'react';
import { BarChart3, CalendarDays, FileSpreadsheet, FileText } from 'lucide-react';

import { Alert, Button, Loader, SectionHeading, Tabs } from '../../components/ui';
import { descargarReporte, obtenerReporte, obtenerReportes } from '../../api/reporteService';
import { primerError } from '../../utils/errores';

const formatoLempiras = (valor) =>
    `L ${Number(valor).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Fecha local AAAA-MM-DD (toISOString usa UTC y podría dar otro día)
const aTexto = (fecha) => {
    const copia = new Date(fecha);
    copia.setMinutes(copia.getMinutes() - copia.getTimezoneOffset());
    return copia.toISOString().slice(0, 10);
};

const hoy = () => new Date();
const RANGOS = {
    'Este mes': () => { const h = hoy(); return [new Date(h.getFullYear(), h.getMonth(), 1), h]; },
    'Mes anterior': () => {
        const h = hoy();
        return [new Date(h.getFullYear(), h.getMonth() - 1, 1), new Date(h.getFullYear(), h.getMonth(), 0)];
    },
    'Últimos 30 días': () => { const h = hoy(); const d = new Date(h); d.setDate(h.getDate() - 29); return [d, h]; },
    'Este año': () => { const h = hoy(); return [new Date(h.getFullYear(), 0, 1), h]; },
};

// Muestra cada valor según su tipo
const mostrar = (valor, dinero) => {
    if (valor === null || valor === undefined || valor === '') return '—';
    if (dinero) return formatoLempiras(valor);
    if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(valor)) {
        return new Date(valor).toLocaleString('es-HN', { dateStyle: 'short', timeStyle: 'short' });
    }
    if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        return new Date(`${valor}T00:00:00`).toLocaleDateString('es-HN');
    }
    return String(valor);
};

const COLOR_ALERTA = { 'Sin stock': 'var(--color-danger)', 'Stock bajo': 'var(--color-warning)', Atrasado: 'var(--color-danger)' };

const panelStyle = {
    background: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '12px', padding: '16px 20px',
};
const campoStyle = {
    padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--light-gray)',
    background: 'var(--bg-color)', color: 'var(--color-dark)',
};
const celdaStyle = { padding: '10px 12px', borderBottom: '1px solid var(--light-gray)', whiteSpace: 'nowrap' };


export default function AdminReportes() {
    const { tienePermiso } = useSesion();
    const puedeExportar = tienePermiso(PERMISOS.EXPORTAR_REPORTES);

    const [reportes, setReportes] = useState([]);
    const [errorLista, setErrorLista] = useState(null);
    const [indice, setIndice] = useState(0);

    const [inicial] = useState(() => RANGOS['Este mes']().map(aTexto));
    const [desde, setDesde] = useState(inicial[0]);
    const [hasta, setHasta] = useState(inicial[1]);

    const [descargando, setDescargando] = useState(null);   // 'pdf' | 'csv' | null
    const [errorDescarga, setErrorDescarga] = useState(null);

    // 1. Qué reportes hay
    useEffect(() => {
        let activo = true;
        obtenerReportes()
            .then((lista) => activo && setReportes(lista))
            .catch((err) => activo && setErrorLista(primerError(err)));
        return () => { activo = false; };
    }, []);

    const reporte = reportes[indice] ?? null;
    const fechas = reporte?.usa_fechas ? { desde, hasta } : {};
    const fechasValidas = !reporte?.usa_fechas || (desde && hasta && desde <= hasta);

    // 2. Los datos del reporte elegido. Se guardan junto con su consulta
    //    para no mostrar datos de otro reporte u otras fechas mientras carga.
    const consulta = reporte && fechasValidas ? `${reporte.clave}|${fechas.desde ?? ''}|${fechas.hasta ?? ''}` : null;
    const [resultado, setResultado] = useState({ consulta: null, datos: null, error: null });

    useEffect(() => {
        if (!consulta) return undefined;
        const [clave, d, h] = consulta.split('|');
        let activo = true;
        obtenerReporte(clave, { desde: d || undefined, hasta: h || undefined })
            .then((datos) => activo && setResultado({ consulta, datos, error: null }))
            .catch((err) => activo && setResultado({ consulta, datos: null, error: primerError(err) }));
        return () => { activo = false; };
    }, [consulta]);

    const actual = resultado.consulta === consulta ? resultado : null;
    const datos = actual?.datos;

    const aplicarRango = (nombre) => {
        const [d, h] = RANGOS[nombre]().map(aTexto);
        setDesde(d);
        setHasta(h);
    };

    const descargar = async (formato) => {
        if (!puedeExportar) return;
        setErrorDescarga(null);
        setDescargando(formato);
        try {
            await descargarReporte(reporte.clave, formato, fechas);
        } catch {
            setErrorDescarga('No se pudo descargar el reporte. Intenta de nuevo.');
        } finally {
            setDescargando(null);
        }
    };

    if (errorLista) {
        return (
            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px 20px' }}>
                <Alert type="danger" title="Sin acceso" message={errorLista} />
            </div>
        );
    }
    if (!reporte) return <Loader text="Cargando reportes..." />;

    return (
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px 20px' }}>
            <SectionHeading eyebrow="Administración" title="Reportes" description={reporte.descripcion} />

            <div style={{ marginBottom: '16px' }}>
                <Tabs tabs={reportes.map((r) => r.titulo.replace('Reporte de ', ''))} activeTab={indice} onChange={setIndice} />
            </div>

            {/* ---------- Filtros y descargas ---------- */}
            <div style={{ ...panelStyle, display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '16px' }}>
                {reporte.usa_fechas ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'flex-end' }}>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                            <CalendarDays size={12} /> Desde<br />
                            <input type="date" style={campoStyle} value={desde} max={hasta} onChange={(e) => setDesde(e.target.value)} />
                        </label>
                        <label style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                            <CalendarDays size={12} /> Hasta<br />
                            <input type="date" style={campoStyle} value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} />
                        </label>
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            {Object.keys(RANGOS).map((nombre) => (
                                <Button key={nombre} variant="outline-primary" size="sm" onClick={() => aplicarRango(nombre)}>{nombre}</Button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>
                        Este reporte muestra la situación actual; no depende de fechas.
                    </span>
                )}

                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button variant="primary" size="sm" disabled={!puedeExportar || !datos || descargando !== null} onClick={() => descargar('pdf')}>
                        <FileText size={14} /> {descargando === 'pdf' ? 'Generando...' : 'PDF'}
                    </Button>
                    <Button variant="outline-dark" size="sm" disabled={!puedeExportar || !datos || descargando !== null} onClick={() => descargar('csv')}>
                        <FileSpreadsheet size={14} /> {descargando === 'csv' ? 'Generando...' : 'Excel (CSV)'}
                    </Button>
                </div>
            </div>

            {!fechasValidas && <Alert type="warning" title="Fechas" message="La fecha inicial no puede ser posterior a la final." />}
            {errorDescarga && <Alert type="danger" title="Descarga" message={errorDescarga} onClose={() => setErrorDescarga(null)} />}
            {actual?.error && <Alert type="danger" title="Atención" message={actual.error} />}
            {fechasValidas && !actual && <Loader text="Generando reporte..." />}

            {datos && (
                <>
                    {/* ---------- Resumen ---------- */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                        {datos.resumen.map((linea) => (
                            <div key={linea.etiqueta} style={panelStyle}>
                                <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>{linea.etiqueta}</div>
                                <div style={{ fontSize: '20px', fontWeight: 'bold', color: 'var(--color-dark)', marginTop: '4px' }}>
                                    {mostrar(linea.valor, linea.dinero)}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* ---------- Detalle ---------- */}
                    {datos.filas.length === 0 ? (
                        <div style={{ ...panelStyle, textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                            <BarChart3 size={40} color="var(--light-gray)" />
                            <p>No hay registros en este periodo.</p>
                        </div>
                    ) : (
                        <div style={{ ...panelStyle, padding: 0, overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', color: 'var(--color-dark)' }}>
                                <thead>
                                    <tr style={{ background: 'var(--color-primary)', color: 'var(--white)', textAlign: 'left' }}>
                                        {datos.columnas.map((c) => (
                                            <th key={c.clave} style={{ ...celdaStyle, textAlign: c.dinero ? 'right' : 'left' }}>{c.titulo}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {datos.filas.map((fila, i) => (
                                        <tr key={i}>
                                            {datos.columnas.map((c) => (
                                                <td key={c.clave} style={{
                                                    ...celdaStyle,
                                                    textAlign: c.dinero ? 'right' : 'left',
                                                    color: COLOR_ALERTA[fila[c.clave]] ?? 'inherit',
                                                    fontWeight: COLOR_ALERTA[fila[c.clave]] ? 'bold' : 'normal',
                                                }}>
                                                    {mostrar(fila[c.clave], c.dinero)}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <small style={{ display: 'block', marginTop: '8px', color: 'var(--text-light)' }}>
                        {datos.filas.length} registro(s) · generado {mostrar(datos.generado)}
                    </small>
                </>
            )}
        </div>
    );
}
