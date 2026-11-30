import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    BarChart3, Loader2, Box, CheckCircle2, Clock, DollarSign, PieChart as PieIcon,
    TrendingUp, Star, Layers, Target, MapPin, Users, Award, RefreshCw, Inbox,
    Calendar, Activity, Zap, FileCheck, Timer, AlertCircle, XCircle, Rocket
} from 'lucide-react';
import { Tabs, Button, SectionHeading } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    PieChart, Pie, Cell, AreaChart, Area, Legend, RadarChart, Radar,
    PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#2c365e', '#a855f7'];

const COLORES_ESTADO = {
    'Completado': '#10b981',
    'En marcha': '#04c9a6',
    'Aceptada': '#2dd2f6',
    'En revisión': '#f59e0b',
    'Cancelada': '#ef4444',
    'Rechazado': '#dc2626',
    'Cancelado': '#64748b',
};

const ESTADOS_ORDEN = ['Completado', 'En marcha', 'Aceptada', 'En revisión', 'Rechazado', 'Cancelado'];

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const PERIODOS = [
    { val: 'dia', label: 'Día', cantidad: 14, subtitulo: 'Últimos 14 días' },
    { val: 'mes', label: 'Mes', cantidad: 6, subtitulo: 'Últimos 6 meses' },
    { val: 'anio', label: 'Año', cantidad: 5, subtitulo: 'Últimos 5 años' },
];

const CANTIDAD_POR_PERIODO = { dia: 14, mes: 6, anio: 5 };

const SUBTITULO_PERIODO = {
    dia: 'Últimos 14 días',
    mes: 'Últimos 6 meses',
    anio: 'Últimos 5 años',
};

const generarPeriodos = (tipo, cantidad) => {
    const hoy = new Date();
    const items = [];
    if (tipo === 'dia') {
        for (let i = cantidad - 1; i >= 0; i--) {
            const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            items.push({ key, label: `${d.getDate()} ${MESES_ABREV[d.getMonth()]}` });
        }
    } else if (tipo === 'anio') {
        for (let i = cantidad - 1; i >= 0; i--) {
            const y = hoy.getFullYear() - i;
            items.push({ key: String(y), label: String(y) });
        }
    } else {
        for (let i = cantidad - 1; i >= 0; i--) {
            const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1);
            items.push({
                key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
                label: MESES_ABREV[d.getMonth()],
            });
        }
    }
    return items;
};

const keyFecha = (fechaStr, tipo) => {
    if (!fechaStr) return null;
    const d = new Date(`${String(fechaStr).slice(0, 10)}T00:00:00`);
    if (isNaN(d.getTime())) return null;
    if (tipo === 'dia') {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    if (tipo === 'anio') return String(d.getFullYear());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

const truncar = (texto, max = 20) => {
    if (!texto) return '';
    const str = String(texto);
    return str.length > max ? `${str.slice(0, max)}…` : str;
};

const TooltipPersonalizado = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
    return (
        <div style={{
            background: 'var(--white)',
            border: '1px solid var(--light-gray)',
            borderRadius: '10px',
            padding: '10px 14px',
            boxShadow: '0 10px 24px rgba(15, 23, 42, 0.12)',
            fontSize: '12px',
            minWidth: '135px',
        }}>
            {label && (
                <p style={{
                    margin: '0 0 6px 0',
                    fontWeight: '700',
                    color: 'var(--color-dark)',
                    borderBottom: '1px solid var(--light-gray)',
                    paddingBottom: '4px',
                }}>
                    {label}
                </p>
            )}
            {payload.map((item, idx) => (
                <div
                    key={idx}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        marginTop: idx > 0 ? '4px' : 0,
                    }}
                >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-light)', fontWeight: '500' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color || item.fill }} />
                        {item.name}
                    </span>
                    <span style={{ color: 'var(--color-dark)', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>
                        {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                    </span>
                </div>
            ))}
        </div>
    );
};

const EstadoVacio = ({ mensaje = 'Sin datos disponibles' }) => (
    <div style={{
        height: '100%',
        minHeight: '220px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        color: 'var(--text-light)',
        background: 'var(--bg-color)',
        borderRadius: '10px',
        border: '1px dashed var(--light-gray)',
        padding: '18px',
        textAlign: 'center',
    }}>
        <Inbox size={24} style={{ opacity: 0.55 }} />
        <span style={{ fontSize: '12px', fontWeight: '500' }}>{mensaje}</span>
    </div>
);

const PeriodoSelector = ({ periodo, onChange }) => (
    <div style={{
        display: 'inline-flex',
        background: 'var(--bg-color)',
        borderRadius: '8px',
        padding: '3px',
        border: '1px solid var(--light-gray)',
        gap: '2px',
    }}>
        {PERIODOS.map(p => {
            const activo = periodo === p.val;
            return (
                <button
                    key={p.val}
                    type="button"
                    onClick={() => onChange(p.val)}
                    style={{
                        padding: '4px 10px',
                        border: 'none',
                        borderRadius: '6px',
                        fontSize: '11px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        background: activo ? 'var(--color-primary)' : 'transparent',
                        color: activo ? 'var(--white)' : 'var(--text-light)',
                        transition: 'all 0.18s ease',
                    }}
                >
                    {p.label}
                </button>
            );
        })}
    </div>
);

const AnilloProgreso = ({ porcentaje, color = '#04c9a6', labelCentral, subLabel }) => {
    const seguro = Math.max(0, Math.min(100, Number(porcentaje) || 0));
    const datos = [
        { name: 'Completado', value: seguro },
        { name: 'Restante', value: 100 - seguro },
    ];
    return (
        <div style={{ position: 'relative', width: '112px', height: '112px', flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={datos}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        startAngle={90}
                        endAngle={-270}
                        innerRadius={38}
                        outerRadius={48}
                        stroke="none"
                        isAnimationActive={false}
                    >
                        <Cell fill={color} />
                        <Cell fill="#e2e8f0" />
                    </Pie>
                </PieChart>
            </ResponsiveContainer>
            <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pointerEvents: 'none',
            }}>
                <span style={{ fontSize: '17px', fontWeight: '800', color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>
                    {labelCentral ?? `${seguro}%`}
                </span>
                {subLabel && (
                    <span style={{ fontSize: '10px', color: 'var(--text-light)', fontWeight: '600' }}>
                        {subLabel}
                    </span>
                )}
            </div>
        </div>
    );
};

const ChartCard = ({ icono, titulo, subtitulo, badge, children, color = '#04c9a6', acciones }) => (
    <div style={{
        background: 'var(--white)',
        padding: '20px 22px',
        borderRadius: '14px',
        border: '1px solid var(--light-gray)',
        boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
    }}>
        <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '12px',
            marginBottom: '14px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--light-gray)',
            flexWrap: 'wrap',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                    background: `${color}14`,
                    color,
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                }}>
                    {icono}
                </div>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>
                            {titulo}
                        </h3>
                        {badge && (
                            <span style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                padding: '2px 9px',
                                borderRadius: '999px',
                                background: `${color}14`,
                                color,
                                fontVariantNumeric: 'tabular-nums',
                            }}>
                                {badge}
                            </span>
                        )}
                    </div>
                    {subtitulo && (
                        <span style={{ display: 'block', marginTop: '2px', color: 'var(--text-light)', fontSize: '12px' }}>
                            {subtitulo}
                        </span>
                    )}
                </div>
            </div>
            {acciones}
        </div>
        <div style={{ flex: 1, minHeight: '250px', width: '100%' }}>
            {children}
        </div>
    </div>
);

export const ClienteDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();

    const [activeTabIndex, setActiveTabIndex] = useState(0);
    const [periodo, setPeriodo] = useState('mes');
    const [servicios, setServicios] = useState([]);
    const [historial, setHistorial] = useState([]);
    const [cargandoServicios, setCargandoServicios] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const cargarDatos = useCallback(async (esManual = false) => {
        if (esManual) setActualizando(true);
        else setCargandoServicios(true);

        const token = getToken();
        const headers = {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
        };

        try {
            const [catalogoResp, misionesResp, historialResp] = await Promise.all([
                fetch(`${API_URL}/catalogo/productos/?tipo_producto=SERVICIO`, { headers }),
                fetch(`${API_URL}/pilotos/misiones/?vista=cliente`, { headers }),
                fetch(`${API_URL}/auth/historial-servicios/`, { headers }),
            ]);

            let catList = [];
            if (catalogoResp.ok) {
                const catalogoData = await catalogoResp.json();
                catList = Array.isArray(catalogoData) ? catalogoData : catalogoData.results || [];
            }

            if (misionesResp.ok) {
                const misionesData = await misionesResp.json();
                const lista = Array.isArray(misionesData) ? misionesData : misionesData.results || [];

                const mappedServicios = lista.map(m => {
                    let statusText = m.estado;
                    if (m.estado === 'COMPLETADA') statusText = 'Completado';
                    else if (m.estado === 'EN_CURSO') statusText = 'En marcha';
                    else if (m.estado === 'ACEPTADA') statusText = 'Aceptada';
                    else if (m.estado === 'PENDIENTE') statusText = 'En revisión';
                    else if (m.estado === 'RECHAZADA') statusText = 'Rechazado';
                    else if (m.estado === 'CANCELADA') statusText = 'Cancelado';

                    const productoCat = catList.find(p => p.id === m.producto);
                    let precioNum = 0;
                    if (productoCat && productoCat.precio_desde) {
                        precioNum = Number(productoCat.precio_desde);
                    }

                    return {
                        id: m.id,
                        categoria: m.categoria || 'Otros',
                        status: statusText,
                        estadoOriginal: m.estado || 'PENDIENTE',
                        fecha: m.fecha_programada,
                        ubicacion: m.ubicacion || 'Sin ubicación',
                        precio: precioNum,
                        pilotoNombre: m.piloto_nombre || 'Sin asignar',
                        estaCalificada: Boolean(m.esta_calificada),
                        producto: m.producto,
                    };
                });
                setServicios(mappedServicios);
            }

            if (historialResp.ok) {
                const historialData = await historialResp.json();
                const listaHist = Array.isArray(historialData) ? historialData : historialData.results || [];
                setHistorial(listaHist);
            }

            setUltimaActualizacion(new Date());
        } catch (error) {
            console.error('Error cargando el dashboard', error);
        } finally {
            setCargandoServicios(false);
            setActualizando(false);
        }
    }, []);

    useEffect(() => {
        cargarDatos(false);
    }, [cargarDatos]);

    useEffect(() => {
        if (cargandoServicios) return;
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                cargarDatos(true);
            }
        }, 60000);
        return () => clearInterval(interval);
    }, [cargandoServicios, cargarDatos]);

    const categoriasUnicas = useMemo(() => {
        const cats = servicios.map(s => s.categoria);
        return [...new Set(cats)];
    }, [servicios]);

    useEffect(() => {
        if (activeTabIndex >= categoriasUnicas.length && categoriasUnicas.length > 0) {
            setActiveTabIndex(0);
        }
    }, [categoriasUnicas.length, activeTabIndex]);

    const categoriaActiva = categoriasUnicas[activeTabIndex] || null;

    const serviciosFiltrados = useMemo(() => {
        if (!categoriaActiva) return [];
        return servicios.filter(s => s.categoria === categoriaActiva);
    }, [servicios, categoriaActiva]);

    const metricasGlobales = useMemo(() => {
        const total = servicios.length;
        const completados = servicios.filter(s => s.status === 'Completado').length;
        const enProceso = servicios.filter(s => ['En revisión', 'Aceptada', 'En marcha'].includes(s.status)).length;
        const cancelados = servicios.filter(s => ['Cancelado', 'Rechazado'].includes(s.status)).length;
        const totalInvertido = servicios
            .filter(s => s.status === 'Completado')
            .reduce((sum, s) => sum + s.precio, 0);
        const totalProyectado = servicios.reduce((sum, s) => sum + s.precio, 0);
        return { total, completados, enProceso, cancelados, totalInvertido, totalProyectado };
    }, [servicios]);

    const pctCompletados = useMemo(() => {
        if (servicios.length === 0) return 0;
        return Math.round((metricasGlobales.completados / servicios.length) * 100);
    }, [servicios.length, metricasGlobales.completados]);

    const pctEnProceso = useMemo(() => {
        if (servicios.length === 0) return 0;
        return Math.round((metricasGlobales.enProceso / servicios.length) * 100);
    }, [servicios.length, metricasGlobales.enProceso]);

    const distribucionEstadosGlobal = useMemo(() => {
        const conteo = {};
        for (const s of servicios) {
            conteo[s.status] = (conteo[s.status] || 0) + 1;
        }
        return ESTADOS_ORDEN
            .filter(est => conteo[est])
            .map(est => ({
                name: est,
                value: conteo[est],
                color: COLORES_ESTADO[est] || '#64748b',
            }));
    }, [servicios]);

    const dataPorTipo = useMemo(() => {
        const conteo = {};
        servicios.forEach(s => {
            conteo[s.categoria] = (conteo[s.categoria] || 0) + 1;
        });
        return Object.keys(conteo).map((key, idx) => ({
            name: key,
            value: conteo[key],
            color: COLORES[idx % COLORES.length],
        }));
    }, [servicios]);

    const dataCostoPromedio = useMemo(() => {
        const acumulado = {};
        const cantidad = {};
        servicios.forEach(s => {
            if (s.precio > 0) {
                acumulado[s.categoria] = (acumulado[s.categoria] || 0) + s.precio;
                cantidad[s.categoria] = (cantidad[s.categoria] || 0) + 1;
            }
        });
        return Object.keys(acumulado).map((key, idx) => ({
            name: key,
            promedio: Math.round(acumulado[key] / cantidad[key]),
            color: COLORES[idx % COLORES.length],
        }));
    }, [servicios]);

    const tendenciaGlobal = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, servicios: 0, inversion: 0 }]));

        servicios.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) {
                mapa[k].servicios += 1;
                mapa[k].inversion += s.precio;
            }
        });

        return periodos.map(p => mapa[p.key]);
    }, [servicios, periodo]);

    const tendenciaEstados = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(
            periodos.map(p => [p.key, { label: p.label, Completado: 0, 'En marcha': 0, Aceptada: 0, 'En revisión': 0, Rechazado: 0, Cancelado: 0 }])
        );

        servicios.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k] && mapa[k][s.status] !== undefined) {
                mapa[k][s.status] += 1;
            }
        });

        return periodos.map(p => mapa[p.key]);
    }, [servicios, periodo]);

    const inversionAcumulada = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, monto: 0 }]));

        servicios.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) {
                mapa[k].monto += s.precio;
            }
        });

        let acumulado = 0;
        return periodos.map(p => {
            acumulado += mapa[p.key].monto;
            return { label: p.label, acumulado: Math.round(acumulado) };
        });
    }, [servicios, periodo]);

    const dataEstadosCategoria = useMemo(() => {
        const conteo = {};
        serviciosFiltrados.forEach(s => {
            conteo[s.status] = (conteo[s.status] || 0) + 1;
        });
        return ESTADOS_ORDEN
            .filter(est => conteo[est])
            .map(est => ({
                name: est,
                value: conteo[est],
                color: COLORES_ESTADO[est] || '#64748b',
            }));
    }, [serviciosFiltrados]);

    const dataTendenciaCategoria = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, cantidad: 0, inversion: 0 }]));

        serviciosFiltrados.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) {
                mapa[k].cantidad += 1;
                mapa[k].inversion += s.precio;
            }
        });

        return periodos.map(p => mapa[p.key]);
    }, [serviciosFiltrados, periodo]);

    const dataInversionCategoria = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, monto: 0 }]));

        serviciosFiltrados.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) {
                mapa[k].monto += s.precio;
            }
        });

        return periodos.map(p => mapa[p.key]);
    }, [serviciosFiltrados, periodo]);

    const dataPilotosCategoria = useMemo(() => {
        const conteo = {};
        serviciosFiltrados.forEach(s => {
            const nombre = s.pilotoNombre || 'Sin asignar';
            conteo[nombre] = (conteo[nombre] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: truncar(nombre, 22), fullName: nombre, misiones: conteo[nombre] }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [serviciosFiltrados]);

    const topPilotosGlobal = useMemo(() => {
        const conteo = {};
        servicios.forEach(s => {
            const nombre = s.pilotoNombre || 'Sin asignar';
            conteo[nombre] = (conteo[nombre] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: truncar(nombre, 22), fullName: nombre, misiones: conteo[nombre] }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [servicios]);

    const topUbicaciones = useMemo(() => {
        const conteo = {};
        servicios.forEach(s => {
            const ubic = s.ubicacion || 'Sin ubicación';
            const key = truncar(ubic, 22);
            conteo[key] = (conteo[key] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: nombre, misiones: conteo[nombre] }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 6);
    }, [servicios]);

    const topUbicacionesCategoria = useMemo(() => {
        const conteo = {};
        serviciosFiltrados.forEach(s => {
            const ubic = s.ubicacion || 'Sin ubicación';
            const key = truncar(ubic, 22);
            conteo[key] = (conteo[key] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: nombre, misiones: conteo[nombre] }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [serviciosFiltrados]);

    const actividadSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        servicios.forEach(s => {
            const k = keyFecha(s.fecha, 'dia');
            if (!k) return;
            const d = new Date(`${k}T00:00:00`);
            if (isNaN(d.getTime())) return;
            counts[d.getDay()] += 1;
        });
        return [1, 2, 3, 4, 5, 6, 0].map(i => ({
            name: DIAS_SEMANA[i],
            value: counts[i],
        }));
    }, [servicios]);

    const inversionSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        servicios.forEach(s => {
            const k = keyFecha(s.fecha, 'dia');
            if (!k) return;
            const d = new Date(`${k}T00:00:00`);
            if (isNaN(d.getTime())) return;
            counts[d.getDay()] += s.precio;
        });
        return [1, 2, 3, 4, 5, 6, 0].map(i => ({
            name: DIAS_SEMANA[i],
            monto: Math.round(counts[i]),
        }));
    }, [servicios]);

    const radarCategoria = useMemo(() => {
        const totalGlobal = Math.max(servicios.length, 1);
        const inversionGlobal = Math.max(metricasGlobales.totalProyectado, 1);
        const completadasGlobal = Math.max(metricasGlobales.completados, 1);

        const catTotal = serviciosFiltrados.length;
        const catInversion = serviciosFiltrados.reduce((s, x) => s + x.precio, 0);
        const catCompletadas = serviciosFiltrados.filter(x => x.status === 'Completado').length;

        return [
            { subject: 'Servicios', cat: Math.round((catTotal / totalGlobal) * 100), global: 100 },
            { subject: 'Inversión', cat: Math.round((catInversion / inversionGlobal) * 100), global: 100 },
            { subject: 'Completados', cat: Math.round((catCompletadas / completadasGlobal) * 100), global: 100 },
        ];
    }, [serviciosFiltrados, servicios.length, metricasGlobales]);

    const calificacionesGlobal = useMemo(() => {
        const calificados = historial.filter(h => {
            const val = h?.calificacion;
            return val !== null && val !== undefined && !isNaN(val) && Number(val) > 0;
        });
        const porEstrella = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        let suma = 0;
        for (const h of calificados) {
            const c = Math.round(Number(h.calificacion));
            if (porEstrella[c] !== undefined) porEstrella[c] += 1;
            suma += Number(h.calificacion);
        }
        const promedio = calificados.length > 0 ? (suma / calificados.length).toFixed(1) : '0.0';
        return {
            promedio,
            total: calificados.length,
            chart: [5, 4, 3, 2, 1].map(e => ({ name: `${e}★`, value: porEstrella[e] })),
        };
    }, [historial]);

    const nombreCompleto = useMemo(() => {
        if (!usuario) return 'Usuario';
        if (usuario.first_name) {
            return `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        }
        if (usuario.email) return usuario.email.split('@')[0];
        return 'Usuario';
    }, [usuario]);

    const tarjetas = [
        {
            label: 'Total Servicios',
            value: metricasGlobales.total,
            sub: `${categoriasUnicas.length} categorías activas`,
            icon: <Box size={19} />,
            color: '#3b82f6',
        },
        {
            label: 'Completados',
            value: metricasGlobales.completados,
            sub: `${pctCompletados}% del total`,
            icon: <CheckCircle2 size={19} />,
            color: '#10b981',
        },
        {
            label: 'En Proceso',
            value: metricasGlobales.enProceso,
            sub: `${pctEnProceso}% actualmente activos`,
            icon: <Clock size={19} />,
            color: '#f59e0b',
        },
        {
            label: 'Inversión Total',
            value: `L ${metricasGlobales.totalProyectado.toLocaleString()}`,
            sub: `L ${metricasGlobales.totalInvertido.toLocaleString()} completados`,
            icon: <DollarSign size={19} />,
            color: '#04c9a6',
        },
    ];

    const subtituloPeriodo = SUBTITULO_PERIODO[periodo];
    const tituloTendencia = periodo === 'dia' ? 'Historial Diario' : periodo === 'mes' ? 'Historial Mensual' : 'Historial Anual';
    const tituloInversion = periodo === 'dia' ? 'Inversión Diaria' : periodo === 'mes' ? 'Inversión Mensual' : 'Inversión Anual';

    if (cargandoSesion || (cargandoServicios && servicios.length === 0)) {
        return (
            <div style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '12px',
                height: '100vh',
                backgroundColor: 'var(--bg-color)',
            }}>
                <Loader2 className="animate-spin" size={44} color="var(--color-primary)" />
                <span style={{ fontSize: '13px', color: 'var(--text-light)', fontWeight: '500' }}>
                    Cargando métricas de servicios...
                </span>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            padding: '28px 36px',
            width: '100%',
            maxWidth: '1640px',
            margin: '0 auto',
            boxSizing: 'border-box',
            backgroundColor: 'var(--bg-color)',
            fontFamily: "'Roboto', sans-serif",
        }}>
            <div style={{
                background: 'var(--white)',
                padding: '20px 26px',
                borderRadius: '14px',
                border: '1px solid var(--light-gray)',
                boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
            }}>
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            fontSize: '11px',
                            fontWeight: '700',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            color: '#2dd2f6',
                            background: '#2dd2f614',
                            padding: '4px 10px',
                            borderRadius: '999px',
                        }}>
                            <Award size={13} /> Panel de Cliente
                        </span>
                        {ultimaActualizacion && (
                            <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                Actualizado {ultimaActualizacion.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        )}
                    </div>
                    <h1 style={{ margin: 0, fontSize: '25px', color: 'var(--color-dark)', fontWeight: '800', letterSpacing: '-0.02em' }}>
                        Bienvenido, {nombreCompleto}
                    </h1>
                    <p style={{ margin: '4px 0 0 0', color: 'var(--text-light)', fontSize: '13px' }}>
                        Resumen analítico global de tus servicios contratados y estado de operaciones.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => cargarDatos(true)}
                    disabled={actualizando}
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '9px 15px',
                        borderRadius: '9px',
                        border: '1px solid var(--light-gray)',
                        background: 'var(--bg-color)',
                        color: 'var(--color-dark)',
                        fontSize: '13px',
                        fontWeight: '600',
                        cursor: actualizando ? 'not-allowed' : 'pointer',
                    }}
                >
                    <RefreshCw size={14} className={actualizando ? 'animate-spin' : ''} />
                    {actualizando ? 'Actualizando...' : 'Actualizar'}
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px' }}>
                {tarjetas.map((t, i) => (
                    <div
                        key={i}
                        style={{
                            background: 'var(--white)',
                            padding: '20px 22px',
                            borderRadius: '14px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '8px',
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                color: 'var(--text-light)',
                                textTransform: 'uppercase',
                                letterSpacing: '0.5px',
                            }}>
                                {t.label}
                            </span>
                            <div style={{
                                color: t.color,
                                background: `${t.color}14`,
                                width: '34px',
                                height: '34px',
                                borderRadius: '9px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                                {t.icon}
                            </div>
                        </div>
                        <h2 style={{
                            margin: 0,
                            fontSize: '28px',
                            color: 'var(--color-dark)',
                            fontWeight: '800',
                            fontVariantNumeric: 'tabular-nums',
                            lineHeight: 1.1,
                        }}>
                            {t.value}
                        </h2>
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{t.sub}</span>
                    </div>
                ))}
            </div>

            {servicios.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '48px 24px',
                    background: 'var(--white)',
                    borderRadius: '14px',
                    border: '1px dashed var(--light-gray)',
                }}>
                    <Box size={50} color="var(--light-gray)" style={{ margin: '0 auto 12px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '17px', marginBottom: '6px' }}>
                        Sin servicios activos
                    </h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '420px', margin: '0 auto', fontSize: '13px' }}>
                        Cuando solicites un servicio, podrás ver su progreso y estadísticas aquí.
                    </p>
                </div>
            ) : (
                <>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                        gap: '20px',
                    }}>
                        <ChartCard
                            icono={<PieIcon size={18} />}
                            titulo="Estados de Servicios"
                            subtitulo="Distribución global de operaciones"
                            badge={`${servicios.length} total`}
                            color="#3b82f6"
                        >
                            {distribucionEstadosGlobal.length === 0 ? (
                                <EstadoVacio mensaje="Sin servicios registrados" />
                            ) : (
                                <ResponsiveContainer width="100%" height={240}>
                                    <PieChart>
                                        <Pie
                                            data={distribucionEstadosGlobal}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="47%"
                                            outerRadius={84}
                                            innerRadius={54}
                                            paddingAngle={3}
                                        >
                                            {distribucionEstadosGlobal.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                            {servicios.length}
                                        </text>
                                        <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                            Servicios
                                        </text>
                                        <Tooltip content={<TooltipPersonalizado />} />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <div style={{
                            background: 'var(--white)',
                            padding: '20px 22px',
                            borderRadius: '14px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '16px',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '12px', borderBottom: '1px solid var(--light-gray)' }}>
                                <div style={{
                                    background: '#04c9a614',
                                    color: '#04c9a6',
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    <CheckCircle2 size={18} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>
                                        Efectividad Global
                                    </h3>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                        Servicios completados frente al total
                                    </span>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '16px', flexWrap: 'wrap', padding: '12px 0' }}>
                                <AnilloProgreso porcentaje={pctCompletados} color="#04c9a6" subLabel="Completados" />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '175px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>Completados</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.completados}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>En proceso</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.enProceso}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>Cancelados</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.cancelados}</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <SectionHeading title="Análisis Global por Tipo de Servicio" />

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        <ChartCard
                            icono={<Layers size={18} />}
                            titulo="Volumen por Categoría"
                            subtitulo="Distribución global de servicios"
                            badge={`${servicios.length} solicitudes`}
                            color="#a855f7"
                        >
                            {dataPorTipo.length === 0 ? (
                                <EstadoVacio mensaje="Sin servicios para distribuir" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <PieChart>
                                        <Pie
                                            data={dataPorTipo}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="47%"
                                            outerRadius={92}
                                            innerRadius={58}
                                            paddingAngle={4}
                                        >
                                            {dataPorTipo.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                            {servicios.length}
                                        </text>
                                        <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                            Total
                                        </text>
                                        <Tooltip content={<TooltipPersonalizado />} />
                                        <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                    </PieChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<TrendingUp size={18} />}
                            titulo={tituloTendencia}
                            subtitulo={subtituloPeriodo}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <AreaChart data={tendenciaGlobal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="gradServicios" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Area
                                        type="monotone"
                                        dataKey="servicios"
                                        name="Servicios"
                                        stroke="#2dd2f6"
                                        fill="url(#gradServicios)"
                                        strokeWidth={2.5}
                                        dot={{ r: 3.5, fill: '#2dd2f6', strokeWidth: 2, stroke: '#fff' }}
                                        activeDot={{ r: 5.5 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<Target size={18} />}
                            titulo="Costo Promedio por Categoría"
                            subtitulo="Inversión media por servicio"
                            color="#f02558"
                        >
                            {dataCostoPromedio.length === 0 ? (
                                <EstadoVacio mensaje="Sin precios registrados en catálogo" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={dataCostoPromedio} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(240, 37, 88, 0.06)' }} />
                                        <Bar dataKey="promedio" name="Costo Promedio (L)" fill="#f02558" radius={[7, 7, 0, 0]} barSize={38}>
                                            {dataCostoPromedio.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Activity size={18} />}
                            titulo="Actividad por Día de Semana"
                            subtitulo="Distribución de servicios solicitados"
                            color="#04c9a6"
                        >
                            {servicios.length === 0 ? (
                                <EstadoVacio mensaje="Sin actividad registrada" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={actividadSemanal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                        <Bar dataKey="value" name="Servicios" radius={[7, 7, 0, 0]} barSize={32}>
                                            {actividadSemanal.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.value > 0 ? '#04c9a6' : '#cbd5e1'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<MapPin size={18} />}
                            titulo="Top Ubicaciones"
                            subtitulo="Zonas con mayor actividad"
                            color="#f1be26"
                        >
                            {topUbicaciones.length === 0 ? (
                                <EstadoVacio mensaje="Sin ubicaciones registradas" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={topUbicaciones} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                        <Bar dataKey="misiones" name="Servicios" fill="#f1be26" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Users size={18} />}
                            titulo="Pilotos Frecuentes"
                            subtitulo="Top 5 asignados globalmente"
                            color="#2c365e"
                        >
                            {topPilotosGlobal.length === 0 ? (
                                <EstadoVacio mensaje="Sin pilotos asignados" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={topPilotosGlobal} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.06)' }} />
                                        <Bar dataKey="misiones" name="Misiones" fill="#2c365e" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<BarChart3 size={18} />}
                            titulo="Tendencia por Estado"
                            subtitulo={`Evolución de estados ${subtituloPeriodo.toLowerCase()}`}
                            color="#f1be26"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <BarChart data={tendenciaEstados} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                    <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" />
                                    <Bar dataKey="Completado" stackId="a" fill={COLORES_ESTADO['Completado']} radius={[0, 0, 0, 0]} />
                                    <Bar dataKey="En marcha" stackId="a" fill={COLORES_ESTADO['En marcha']} />
                                    <Bar dataKey="Aceptada" stackId="a" fill={COLORES_ESTADO['Aceptada']} />
                                    <Bar dataKey="En revisión" stackId="a" fill={COLORES_ESTADO['En revisión']} />
                                    <Bar dataKey="Rechazado" stackId="a" fill={COLORES_ESTADO['Rechazado']} />
                                    <Bar dataKey="Cancelado" stackId="a" fill={COLORES_ESTADO['Cancelado']} radius={[7, 7, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<DollarSign size={18} />}
                            titulo="Inversión Acumulada"
                            subtitulo={`Gasto acumulado ${subtituloPeriodo.toLowerCase()}`}
                            badge={`L ${metricasGlobales.totalProyectado.toLocaleString()}`}
                            color="#04c9a6"
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <AreaChart data={inversionAcumulada} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="gradAcumulada" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#04c9a6" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="#04c9a6" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Area
                                        type="monotone"
                                        dataKey="acumulado"
                                        name="Acumulado (L)"
                                        stroke="#04c9a6"
                                        fill="url(#gradAcumulada)"
                                        strokeWidth={2.5}
                                        dot={{ r: 3.5, fill: '#04c9a6', strokeWidth: 2, stroke: '#fff' }}
                                        activeDot={{ r: 5.5 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </ChartCard>
                    </div>

                    <SectionHeading title="Detalle por Categoría" />

                    <div style={{ display: 'flex', paddingTop: '4px', marginBottom: '4px', flexWrap: 'wrap', gap: '8px' }}>
                        {categoriasUnicas.length > 1 ? (
                            <Tabs
                                tabs={categoriasUnicas}
                                activeTab={activeTabIndex}
                                onChange={(index) => setActiveTabIndex(index)}
                            />
                        ) : (
                            <span style={{ fontWeight: '700', color: 'var(--color-dark)', fontSize: '15px', padding: '8px 0' }}>
                                Categoría: {categoriasUnicas[0]}
                            </span>
                        )}
                    </div>

                    {categoriaActiva && (
                        <>
                            <div style={{
                                background: 'var(--white)',
                                padding: '18px 22px',
                                borderRadius: '14px',
                                border: '1px solid var(--light-gray)',
                                boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                                display: 'flex',
                                flexWrap: 'wrap',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '16px',
                            }}>
                                <div>
                                    <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)' }}>
                                        Análisis de Categoría
                                    </span>
                                    <h3 style={{ margin: '3px 0', fontSize: '17px', fontWeight: '800', color: 'var(--color-dark)' }}>
                                        {categoriaActiva}
                                    </h3>
                                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-light)' }}>
                                        {serviciosFiltrados.length} servicios en esta categoría frente a {servicios.length} globales.
                                    </p>
                                </div>
                                <AnilloProgreso
                                    porcentaje={servicios.length > 0 ? Math.round((serviciosFiltrados.length / servicios.length) * 100) : 0}
                                    color="#04c9a6"
                                    subLabel="Del total"
                                />
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                                <ChartCard
                                    icono={<BarChart3 size={18} />}
                                    titulo={tituloTendencia}
                                    subtitulo={`Evolución de ${categoriaActiva}`}
                                    color="#2dd2f6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={dataTendenciaCategoria} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(45, 210, 246, 0.06)' }} />
                                            <Bar dataKey="cantidad" name="Servicios" fill="#2dd2f6" radius={[7, 7, 0, 0]} barSize={36} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </ChartCard>

                                <ChartCard
                                    icono={<PieIcon size={18} />}
                                    titulo="Estados de la Categoría"
                                    subtitulo={`Distribución actual de ${categoriaActiva}`}
                                    badge={`${serviciosFiltrados.length} registros`}
                                    color="#f1be26"
                                >
                                    {dataEstadosCategoria.length === 0 ? (
                                        <EstadoVacio mensaje="Sin servicios en esta categoría" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <PieChart>
                                                <Pie
                                                    data={dataEstadosCategoria}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    cx="50%"
                                                    cy="47%"
                                                    outerRadius={92}
                                                    innerRadius={58}
                                                    paddingAngle={4}
                                                >
                                                    {dataEstadosCategoria.map((entry, idx) => (
                                                        <Cell key={idx} fill={entry.color} />
                                                    ))}
                                                </Pie>
                                                <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                                    {serviciosFiltrados.length}
                                                </text>
                                                <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                                    Servicios
                                                </text>
                                                <Tooltip content={<TooltipPersonalizado />} />
                                                <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<DollarSign size={18} />}
                                    titulo={tituloInversion}
                                    subtitulo={`Inversión de ${categoriaActiva}`}
                                    badge={`L ${serviciosFiltrados.reduce((s, x) => s + x.precio, 0).toLocaleString()}`}
                                    color="#04c9a6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height={265}>
                                        <AreaChart data={dataInversionCategoria} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradInvCat" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#04c9a6" stopOpacity={0.35} />
                                                    <stop offset="95%" stopColor="#04c9a6" stopOpacity={0.0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Area
                                                type="monotone"
                                                dataKey="monto"
                                                name="Inversión (L)"
                                                stroke="#04c9a6"
                                                fill="url(#gradInvCat)"
                                                strokeWidth={2.5}
                                                dot={{ r: 3.5, fill: '#04c9a6', strokeWidth: 2, stroke: '#fff' }}
                                                activeDot={{ r: 5.5 }}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </ChartCard>

                                <ChartCard
                                    icono={<Users size={18} />}
                                    titulo="Pilotos en esta Categoría"
                                    subtitulo="Top 5 asignados"
                                    color="#2c365e"
                                >
                                    {dataPilotosCategoria.length === 0 ? (
                                        <EstadoVacio mensaje="Sin pilotos en esta categoría" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <BarChart data={dataPilotosCategoria} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                                <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                                <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.06)' }} />
                                                <Bar dataKey="misiones" name="Misiones" fill="#2c365e" radius={[0, 7, 7, 0]} barSize={24} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<MapPin size={18} />}
                                    titulo="Ubicaciones de la Categoría"
                                    subtitulo="Top 5 zonas más frecuentes"
                                    color="#f1be26"
                                >
                                    {topUbicacionesCategoria.length === 0 ? (
                                        <EstadoVacio mensaje="Sin ubicaciones registradas" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <BarChart data={topUbicacionesCategoria} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                                <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                                <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                                <Bar dataKey="misiones" name="Servicios" fill="#f1be26" radius={[0, 7, 7, 0]} barSize={24} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<Target size={18} />}
                                    titulo="Comparativa vs Global"
                                    subtitulo="Rendimiento de la categoría"
                                    color="#f02558"
                                >
                                    <ResponsiveContainer width="100%" height={265}>
                                        <RadarChart outerRadius="70%" data={radarCategoria}>
                                            <PolarGrid stroke="#e2e8f0" />
                                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} />
                                            <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} domain={[0, 100]} />
                                            <Radar name="Categoría" dataKey="cat" stroke="#f02558" fill="#f02558" fillOpacity={0.35} />
                                            <Radar name="Global (100%)" dataKey="global" stroke="#cbd5e1" fill="#cbd5e1" fillOpacity={0.12} />
                                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                            </div>
                        </>
                    )}

                    <SectionHeading title="Historial y Calificaciones" />

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        <ChartCard
                            icono={<Star size={18} />}
                            titulo="Calificaciones Recibidas"
                            subtitulo="Distribución de valoraciones del historial"
                            badge={`${calificacionesGlobal.promedio} ★ · ${calificacionesGlobal.total} total`}
                            color="#f1be26"
                        >
                            {calificacionesGlobal.total === 0 ? (
                                <EstadoVacio mensaje="Aún no hay servicios calificados" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={calificacionesGlobal.chart} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                        <Bar dataKey="value" name="Servicios" fill="#f1be26" radius={[7, 7, 0, 0]} barSize={38} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Zap size={18} />}
                            titulo="Inversión por Día"
                            subtitulo="Gasto por día de la semana"
                            badge={`L ${metricasGlobales.totalProyectado.toLocaleString()}`}
                            color="#a855f7"
                        >
                            {inversionSemanal.every(i => i.monto === 0) ? (
                                <EstadoVacio mensaje="Sin inversión registrada" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={inversionSemanal} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(168, 85, 247, 0.06)' }} />
                                        <Bar dataKey="monto" name="Inversión (L)" radius={[7, 7, 0, 0]} barSize={32}>
                                            {inversionSemanal.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.monto > 0 ? '#a855f7' : '#cbd5e1'} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>
                    </div>
                </>
            )}
        </div>
    );
};