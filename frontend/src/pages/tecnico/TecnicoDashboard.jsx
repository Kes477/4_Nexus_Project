import { useState, useEffect, useMemo, useCallback } from 'react';
import { Wrench, Loader2, Box, CheckCircle2, Clock, AlertTriangle, PieChart as PieIcon, TrendingUp, Layers, Activity, Users, Calendar, Target, Timer, RefreshCw, Inbox, Award, BarChart3, Zap, Gauge, Cpu
} from 'lucide-react';
import { SectionHeading } from '../../components/ui';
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
    'Recibida': '#3b82f6',
    'En diagnóstico': '#a78bfa',
    'En reparación': '#f59e0b',
    'Finalizada': '#10b981',
    'Entregada': '#04c9a6',
    'Cancelada': '#ef4444',
};

const ESTADOS_ORDEN = ['Recibida', 'En diagnóstico', 'En reparación', 'Finalizada', 'Entregada', 'Cancelada'];

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const PERIODOS = [
    { val: 'dia', label: 'Día', cantidad: 14, subtitulo: 'Últimos 14 días' },
    { val: 'mes', label: 'Mes', cantidad: 6, subtitulo: 'Últimos 6 meses' },
    { val: 'anio', label: 'Año', cantidad: 5, subtitulo: 'Últimos 5 años' },
];

const CANTIDAD_POR_PERIODO = { dia: 14, mes: 6, anio: 5 };
const SUBTITULO_PERIODO = { dia: 'Últimos 14 días', mes: 'Últimos 6 meses', anio: 'Últimos 5 años' };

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
    const d = new Date(fechaStr);
    if (isNaN(d.getTime())) return null;
    if (tipo === 'dia') {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    if (tipo === 'anio') return String(d.getFullYear());
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const truncar = (texto, max = 22) => {
    if (!texto) return '';
    const str = String(texto);
    return str.length > max ? `${str.slice(0, max)}…` : str;
};

const getDiasReparacion = (o) => {
    if (!o.fecha_recepcion || !o.fecha_cierre) return null;
    const inicio = new Date(o.fecha_recepcion);
    const fin = new Date(o.fecha_cierre);
    if (isNaN(inicio.getTime()) || isNaN(fin.getTime())) return null;
    const diff = (fin - inicio) / (1000 * 60 * 60 * 24);
    return diff > 0 ? diff : null;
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

export const TecnicoDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();

    const [periodo, setPeriodo] = useState('mes');
    const [ordenes, setOrdenes] = useState([]);
    const [cargandoOrdenes, setCargandoOrdenes] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const cargarOrdenes = useCallback(async (esManual = false) => {
        if (esManual) setActualizando(true);
        else setCargandoOrdenes(true);

        const token = getToken();

        try {
            const res = await fetch(`${API_URL}/reparaciones/ordenes/`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (res.ok) {
                const data = await res.json();
                const lista = Array.isArray(data) ? data : data.results || [];

                const mapped = lista.map(o => {
                    let estadoTexto = 'Recibida';
                    if (o.estado === 'EN_DIAGNOSTICO') estadoTexto = 'En diagnóstico';
                    else if (o.estado === 'EN_REPARACION') estadoTexto = 'En reparación';
                    else if (o.estado === 'FINALIZADA') estadoTexto = 'Finalizada';
                    else if (o.estado === 'ENTREGADA') estadoTexto = 'Entregada';
                    else if (o.estado === 'CANCELADA') estadoTexto = 'Cancelada';

                    return {
                        id: o.id,
                        marca: o.equipo_detalle?.marca || 'Desconocida',
                        modelo: o.equipo_detalle?.modelo || 'Sin modelo',
                        numero_serie: o.equipo_detalle?.numero_serie || '',
                        estado: estadoTexto,
                        estadoOriginal: o.estado,
                        fecha_recepcion: o.fecha_recepcion,
                        fecha_cierre: o.fecha_cierre,
                        cliente: o.cliente_nombre || 'Cliente',
                        tecnico: o.tecnico_nombre || '',
                        descripcion: o.descripcion_problema || '',
                    };
                });

                setOrdenes(mapped);
                setUltimaActualizacion(new Date());
            }
        } catch (error) {
            console.error('Error cargando órdenes', error);
        } finally {
            setCargandoOrdenes(false);
            setActualizando(false);
        }
    }, []);

    useEffect(() => {
        cargarOrdenes(false);
    }, [cargarOrdenes]);

    useEffect(() => {
        if (cargandoOrdenes) return;
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                cargarOrdenes(true);
            }
        }, 60000);
        return () => clearInterval(interval);
    }, [cargandoOrdenes, cargarOrdenes]);

    const metricasGlobales = useMemo(() => {
        const total = ordenes.length;
        const enProceso = ordenes.filter(o => ['Recibida', 'En diagnóstico', 'En reparación'].includes(o.estado)).length;
        const finalizadas = ordenes.filter(o => ['Finalizada', 'Entregada'].includes(o.estado)).length;
        const canceladas = ordenes.filter(o => o.estado === 'Cancelada').length;
        const pendientes = ordenes.filter(o => o.estado === 'Recibida').length;

        return { total, enProceso, finalizadas, canceladas, pendientes };
    }, [ordenes]);

    const pctFinalizadas = useMemo(() => {
        if (ordenes.length === 0) return 0;
        return Math.round((metricasGlobales.finalizadas / ordenes.length) * 100);
    }, [ordenes.length, metricasGlobales.finalizadas]);

    const pctEnProceso = useMemo(() => {
        if (ordenes.length === 0) return 0;
        return Math.round((metricasGlobales.enProceso / ordenes.length) * 100);
    }, [ordenes.length, metricasGlobales.enProceso]);

    const tiempoPromedioGlobal = useMemo(() => {
        const tiempos = ordenes.map(getDiasReparacion).filter(t => t !== null);
        if (tiempos.length === 0) return '0.0';
        const suma = tiempos.reduce((s, t) => s + t, 0);
        return (suma / tiempos.length).toFixed(1);
    }, [ordenes]);

    const dataEstadosGlobal = useMemo(() => {
        const conteo = {};
        for (const o of ordenes) {
            conteo[o.estado] = (conteo[o.estado] || 0) + 1;
        }
        return ESTADOS_ORDEN
            .filter(est => conteo[est])
            .map(est => ({
                name: est,
                value: conteo[est],
                color: COLORES_ESTADO[est] || '#64748b',
            }));
    }, [ordenes]);

    const dataMarcas = useMemo(() => {
        const conteo = {};
        for (const o of ordenes) {
            const key = o.marca || 'Desconocida';
            conteo[key] = (conteo[key] || 0) + 1;
        }
        return Object.entries(conteo)
            .map(([nombre, cantidad]) => ({ name: truncar(nombre, 20), cantidad }))
            .sort((a, b) => b.cantidad - a.cantidad)
            .slice(0, 6);
    }, [ordenes]);

    const dataModelos = useMemo(() => {
        const conteo = {};
        for (const o of ordenes) {
            const key = o.modelo || 'Sin modelo';
            conteo[key] = (conteo[key] || 0) + 1;
        }
        return Object.entries(conteo)
            .map(([nombre, cantidad]) => ({ name: truncar(nombre, 20), cantidad }))
            .sort((a, b) => b.cantidad - a.cantidad)
            .slice(0, 6);
    }, [ordenes]);

    const dataTendencia = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, recibidas: 0, completadas: 0 }]));

        for (const o of ordenes) {
            const kIngreso = keyFecha(o.fecha_recepcion, periodo);
            if (kIngreso && mapa[kIngreso]) mapa[kIngreso].recibidas += 1;

            if (o.fecha_cierre && ['Finalizada', 'Entregada'].includes(o.estado)) {
                const kCierre = keyFecha(o.fecha_cierre, periodo);
                if (kCierre && mapa[kCierre]) mapa[kCierre].completadas += 1;
            }
        }

        return periodos.map(p => mapa[p.key]);
    }, [ordenes, periodo]);

    const dataTendenciaEstados = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const plantilla = { label: '', Recibida: 0, 'En diagnóstico': 0, 'En reparación': 0, Finalizada: 0, Entregada: 0, Cancelada: 0 };
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { ...plantilla, label: p.label }]));

        for (const o of ordenes) {
            const k = keyFecha(o.fecha_recepcion, periodo);
            if (k && mapa[k] && mapa[k][o.estado] !== undefined) {
                mapa[k][o.estado] += 1;
            }
        }

        return periodos.map(p => mapa[p.key]);
    }, [ordenes, periodo]);

    const dataActividadSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        for (const o of ordenes) {
            if (!o.fecha_recepcion) continue;
            const d = new Date(o.fecha_recepcion);
            if (isNaN(d.getTime())) continue;
            counts[d.getDay()] += 1;
        }
        return [1, 2, 3, 4, 5, 6, 0].map(i => ({ name: DIAS_SEMANA[i], value: counts[i] }));
    }, [ordenes]);

    const dataTopClientes = useMemo(() => {
        const conteo = {};
        for (const o of ordenes) {
            const key = truncar(o.cliente || 'Cliente', 20);
            conteo[key] = (conteo[key] || 0) + 1;
        }
        return Object.entries(conteo)
            .map(([nombre, cantidad]) => ({ name: nombre, cantidad }))
            .sort((a, b) => b.cantidad - a.cantidad)
            .slice(0, 6);
    }, [ordenes]);

    const dataTiempoPorMarca = useMemo(() => {
        const mapa = {};
        for (const o of ordenes) {
            const t = getDiasReparacion(o);
            if (t === null) continue;
            const marca = o.marca || 'Desconocida';
            if (!mapa[marca]) mapa[marca] = { suma: 0, count: 0 };
            mapa[marca].suma += t;
            mapa[marca].count += 1;
        }
        return Object.entries(mapa)
            .map(([name, d]) => ({
                name: truncar(name, 18),
                promedio: Number((d.suma / d.count).toFixed(1)),
                total: d.count,
            }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 6);
    }, [ordenes]);

    const dataRadar = useMemo(() => {
        const total = Math.max(ordenes.length, 1);
        return ESTADOS_ORDEN.map(est => {
            const c = ordenes.filter(o => o.estado === est).length;
            return {
                subject: est,
                Porcentaje: Math.round((c / total) * 100),
                fullMark: 100,
            };
        });
    }, [ordenes]);

    const dataCierreSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        for (const o of ordenes) {
            if (!o.fecha_cierre || !['Finalizada', 'Entregada'].includes(o.estado)) continue;
            const d = new Date(o.fecha_cierre);
            if (isNaN(d.getTime())) continue;
            counts[d.getDay()] += 1;
        }
        return [1, 2, 3, 4, 5, 6, 0].map(i => ({ name: DIAS_SEMANA[i], value: counts[i] }));
    }, [ordenes]);

    const nombreCompleto = useMemo(() => {
        if (!usuario) return 'Técnico';
        if (usuario.first_name) {
            return `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        }
        if (usuario.email) return usuario.email.split('@')[0];
        return 'Técnico';
    }, [usuario]);

    const tarjetas = [
        {
            label: 'Total Órdenes',
            value: metricasGlobales.total,
            sub: `${dataMarcas.length} marcas atendidas`,
            icon: <Box size={19} />,
            color: '#3b82f6',
        },
        {
            label: 'En Proceso',
            value: metricasGlobales.enProceso,
            sub: `${pctEnProceso}% requieren atención`,
            icon: <Clock size={19} />,
            color: '#f59e0b',
        },
        {
            label: 'Completadas',
            value: metricasGlobales.finalizadas,
            sub: `${pctFinalizadas}% del total`,
            icon: <CheckCircle2 size={19} />,
            color: '#10b981',
        },
        {
            label: 'Tiempo Promedio',
            value: `${tiempoPromedioGlobal} d`,
            sub: 'Duración media de reparación',
            icon: <Timer size={19} />,
            color: '#04c9a6',
        },
    ];

    const subtituloPeriodo = SUBTITULO_PERIODO[periodo];

    if (cargandoSesion || (cargandoOrdenes && ordenes.length === 0)) {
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
                    Cargando métricas de reparación...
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
                            color: '#f59e0b',
                            background: '#f59e0b14',
                            padding: '4px 10px',
                            borderRadius: '999px',
                        }}>
                            <Award size={13} /> Panel de Técnico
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
                        Resumen analítico de tus órdenes de reparación asignadas y flujo de trabajo técnico.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => cargarOrdenes(true)}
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

            {ordenes.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '48px 24px',
                    background: 'var(--white)',
                    borderRadius: '14px',
                    border: '1px dashed var(--light-gray)',
                }}>
                    <Wrench size={50} color="var(--light-gray)" style={{ margin: '0 auto 12px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '17px', marginBottom: '6px' }}>
                        Sin órdenes asignadas
                    </h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '420px', margin: '0 auto', fontSize: '13px' }}>
                        Cuando se te asigne una reparación, verás aquí el análisis completo de tu carga de trabajo.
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
                            titulo="Estados de Órdenes"
                            subtitulo="Distribución actual de reparaciones"
                            badge={`${ordenes.length} órdenes`}
                            color="#f1be26"
                        >
                            {dataEstadosGlobal.length === 0 ? (
                                <EstadoVacio mensaje="Sin órdenes registradas" />
                            ) : (
                                <ResponsiveContainer width="100%" height={240}>
                                    <PieChart>
                                        <Pie
                                            data={dataEstadosGlobal}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="47%"
                                            outerRadius={84}
                                            innerRadius={54}
                                            paddingAngle={3}
                                        >
                                            {dataEstadosGlobal.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                            {ordenes.length}
                                        </text>
                                        <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                            Órdenes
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
                                    background: '#10b98114',
                                    color: '#10b981',
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    <Gauge size={18} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>
                                        Tasa de Finalización
                                    </h3>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                        Órdenes completadas frente al total
                                    </span>
                                </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '16px', flexWrap: 'wrap', padding: '12px 0' }}>
                                <AnilloProgreso porcentaje={pctFinalizadas} color="#10b981" subLabel="Finalizadas" />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '175px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>Finalizadas</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.finalizadas}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>En proceso</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.enProceso}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>Pendientes</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.pendientes}</strong>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-light)' }}>Canceladas</span>
                                        <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{metricasGlobales.canceladas}</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <SectionHeading title="Análisis Global de Reparaciones" />

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        <ChartCard
                            icono={<TrendingUp size={18} />}
                            titulo="Flujo de Reparaciones"
                            subtitulo={subtituloPeriodo}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <AreaChart data={dataTendencia} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="gradRecibidas" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.0} />
                                        </linearGradient>
                                        <linearGradient id="gradCompletadas" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                    <Area
                                        type="monotone"
                                        dataKey="recibidas"
                                        name="Recibidas"
                                        stroke="#2dd2f6"
                                        fill="url(#gradRecibidas)"
                                        strokeWidth={2.5}
                                        dot={{ r: 3.5, fill: '#2dd2f6', strokeWidth: 2, stroke: '#fff' }}
                                        activeDot={{ r: 5.5 }}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="completadas"
                                        name="Completadas"
                                        stroke="#10b981"
                                        fill="url(#gradCompletadas)"
                                        strokeWidth={2.5}
                                        dot={{ r: 3.5, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                                        activeDot={{ r: 5.5 }}
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<Layers size={18} />}
                            titulo="Top Marcas Atendidas"
                            subtitulo="Equipos con más reparaciones"
                            badge={`${dataMarcas.length} marcas`}
                            color="#a855f7"
                        >
                            {dataMarcas.length === 0 ? (
                                <EstadoVacio mensaje="Sin marcas registradas" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={dataMarcas} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={110} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(168, 85, 247, 0.06)' }} />
                                        <Bar dataKey="cantidad" name="Órdenes" fill="#a855f7" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Cpu size={18} />}
                            titulo="Top Modelos"
                            subtitulo="Equipos más frecuentes"
                            badge={`${dataModelos.length} modelos`}
                            color="#2c365e"
                        >
                            {dataModelos.length === 0 ? (
                                <EstadoVacio mensaje="Sin modelos registrados" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={dataModelos} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.06)' }} />
                                        <Bar dataKey="cantidad" name="Órdenes" fill="#2c365e" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Calendar size={18} />}
                            titulo="Actividad Semanal"
                            subtitulo="Órdenes recibidas por día de semana"
                            color="#04c9a6"
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <BarChart data={dataActividadSemanal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                    <Bar dataKey="value" name="Órdenes" radius={[7, 7, 0, 0]} barSize={32}>
                                        {dataActividadSemanal.map((entry, idx) => (
                                            <Cell key={idx} fill={entry.value > 0 ? '#04c9a6' : '#cbd5e1'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<CheckCircle2 size={18} />}
                            titulo="Cierres Semanales"
                            subtitulo="Reparaciones finalizadas por día"
                            badge={`${metricasGlobales.finalizadas} cerradas`}
                            color="#10b981"
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <BarChart data={dataCierreSemanal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(16, 185, 129, 0.06)' }} />
                                    <Bar dataKey="value" name="Cierres" radius={[7, 7, 0, 0]} barSize={32}>
                                        {dataCierreSemanal.map((entry, idx) => (
                                            <Cell key={idx} fill={entry.value > 0 ? '#10b981' : '#cbd5e1'} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<Users size={18} />}
                            titulo="Top Clientes"
                            subtitulo="Clientes con más reparaciones"
                            color="#3b82f6"
                        >
                            {dataTopClientes.length === 0 ? (
                                <EstadoVacio mensaje="Sin clientes registrados" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={dataTopClientes} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                                        <Bar dataKey="cantidad" name="Órdenes" fill="#3b82f6" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>
                    </div>

                    <SectionHeading title="Rendimiento y Tiempos" />

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        <ChartCard
                            icono={<BarChart3 size={18} />}
                            titulo="Tendencia por Estado"
                            subtitulo={`Evolución del flujo ${subtituloPeriodo.toLowerCase()}`}
                            color="#f1be26"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <BarChart data={dataTendenciaEstados} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                    <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" />
                                    <Bar dataKey="Recibida" stackId="a" fill={COLORES_ESTADO['Recibida']} />
                                    <Bar dataKey="En diagnóstico" stackId="a" fill={COLORES_ESTADO['En diagnóstico']} />
                                    <Bar dataKey="En reparación" stackId="a" fill={COLORES_ESTADO['En reparación']} />
                                    <Bar dataKey="Finalizada" stackId="a" fill={COLORES_ESTADO['Finalizada']} />
                                    <Bar dataKey="Entregada" stackId="a" fill={COLORES_ESTADO['Entregada']} />
                                    <Bar dataKey="Cancelada" stackId="a" fill={COLORES_ESTADO['Cancelada']} radius={[7, 7, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<Timer size={18} />}
                            titulo="Tiempo Promedio por Marca"
                            subtitulo="Días promedio de reparación"
                            badge={`${tiempoPromedioGlobal} días`}
                            color="#04c9a6"
                        >
                            {dataTiempoPorMarca.length === 0 ? (
                                <EstadoVacio mensaje="Sin reparaciones cerradas con fecha de cierre" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={dataTiempoPorMarca} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                        <Bar dataKey="promedio" name="Días promedio" radius={[7, 7, 0, 0]} barSize={36}>
                                            {dataTiempoPorMarca.map((entry, idx) => (
                                                <Cell key={idx} fill={COLORES[idx % COLORES.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Target size={18} />}
                            titulo="Distribución Normalizada"
                            subtitulo="Porcentaje por estado (0-100%)"
                            color="#f02558"
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <RadarChart outerRadius="70%" data={dataRadar}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} />
                                    <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} domain={[0, 100]} />
                                    <Radar name="Órdenes (%)" dataKey="Porcentaje" stroke="#f02558" fill="#f02558" fillOpacity={0.28} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <div style={{
                            background: 'var(--white)',
                            padding: '20px 22px',
                            borderRadius: '14px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '14px',
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '12px', borderBottom: '1px solid var(--light-gray)' }}>
                                <div style={{
                                    background: '#f1be2614',
                                    color: '#f1be26',
                                    width: '36px',
                                    height: '36px',
                                    borderRadius: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}>
                                    <Zap size={18} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>
                                        Resumen Rápido
                                    </h3>
                                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                        Indicadores clave de tu operación
                                    </span>
                                </div>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                                <div style={{
                                    background: 'var(--bg-color)',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--light-gray)',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                                        <Activity size={13} color="#3b82f6" />
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase' }}>Carga Activa</span>
                                    </div>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--color-dark)' }}>{metricasGlobales.enProceso}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-light)' }}>En proceso</div>
                                </div>

                                <div style={{
                                    background: 'var(--bg-color)',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--light-gray)',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                                        <CheckCircle2 size={13} color="#10b981" />
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase' }}>Cerradas</span>
                                    </div>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--color-dark)' }}>{metricasGlobales.finalizadas}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-light)' }}>{pctFinalizadas}% del total</div>
                                </div>

                                <div style={{
                                    background: 'var(--bg-color)',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--light-gray)',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                                        <AlertTriangle size={13} color="#ef4444" />
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase' }}>Canceladas</span>
                                    </div>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--color-dark)' }}>{metricasGlobales.canceladas}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-light)' }}>Del total</div>
                                </div>

                                <div style={{
                                    background: 'var(--bg-color)',
                                    padding: '14px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--light-gray)',
                                }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                                        <Timer size={13} color="#04c9a6" />
                                        <span style={{ fontSize: '10px', fontWeight: '700', color: 'var(--text-light)', textTransform: 'uppercase' }}>Promedio</span>
                                    </div>
                                    <div style={{ fontSize: '20px', fontWeight: '800', color: 'var(--color-dark)' }}>{tiempoPromedioGlobal}</div>
                                    <div style={{ fontSize: '11px', color: 'var(--text-light)' }}>Días por orden</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default TecnicoDashboard;