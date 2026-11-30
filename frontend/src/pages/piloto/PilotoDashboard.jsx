import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Camera, Home, Zap, Video, Compass, Sprout, Factory, Film, Mountain, Eye,
    Clock, Map, Rocket, DollarSign, FileCheck, Timer, Star, Drone,
    BarChart3, PieChart as PieIcon, TrendingUp, Layers, Target, Loader2,
    Users, RefreshCw, Inbox, Award, ClipboardList, CheckCircle2
} from 'lucide-react';
import {
    ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis,
    Tooltip, Legend
} from 'recharts';
import { useSesion } from '../../hooks/useSesion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const KEYWORDS_TECNICO = [
    'reparac', 'reparaci', 'mantenim', 'tecnico', 'técnico',
    'diagnost', 'diagnóst', 'soldadur', 'calibraci', 'repuesto',
];

const ESTADOS_MISION = {
    EN_CURSO: { label: 'En curso', color: '#3b82f6' },
    ACEPTADA: { label: 'Aceptada', color: '#2dd2f6' },
    PENDIENTE: { label: 'Pendiente', color: '#f1be26' },
    COMPLETADA: { label: 'Completada', color: '#04c9a6' },
    RECHAZADA: { label: 'Rechazada', color: '#f02558' },
    CANCELADA: { label: 'Cancelada', color: '#64748b' },
};

const authFetch = async (path) => {
    const res = await fetch(`${API_URL}${path}`, {
        headers: {
            'Authorization': `Bearer ${getToken()}`,
            'Content-Type': 'application/json',
        },
    });
    if (!res.ok) return null;
    return res.json();
};

const ICONOS_CATEGORIA = {
    fotografia: Camera, inspeccion_hogar: Home, carreras_fpv: Zap, videografia: Video,
    exploracion: Compass, agronomia: Sprout, inspeccion_industrial: Factory, audiovisual_pro: Film,
    topografia: Mountain, vigilancia: Eye, fumigacion: Sprout, agricultura: Sprout, seguridad: Eye,
};

const iconoDe = (id) => ICONOS_CATEGORIA[id] || Drone;

const formatearCategoria = (id) => {
    if (!id) return '';
    return String(id).replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim();
};

const normalizarCategoria = (c) => formatearCategoria(c).toLowerCase();

const safeNum = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
};

const esServicioDeVuelo = (registro) => {
    const texto = [registro?.categoria, registro?.tipo_servicio, registro?.referencia]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
    return !KEYWORDS_TECNICO.some((kw) => texto.includes(kw));
};

const tieneCalificacion = (item) => {
    const val = item?.calificacion;
    return val !== null && val !== undefined && !isNaN(val) && Number(val) > 0;
};

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#3b82f6', '#a855f7'];

const COLORES_METRICA = { Horas: '#04c9a6', Capturas: '#2dd2f6', Distancia: '#f1be26', Misiones: '#f02558' };

const getHoras = (m) => {
    if (m.duracion_horas != null && Number.isFinite(Number(m.duracion_horas)) && Number(m.duracion_horas) > 0) {
        return Number(m.duracion_horas);
    }
    if (!m.fecha_cierre || !m.fecha_creacion) return 0;
    const diff = (new Date(m.fecha_cierre) - new Date(m.fecha_creacion)) / 3600000;
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
};

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const DIAS_SEMANA = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

const PERIODOS = [
    { val: 'dia', label: 'Día', cantidad: 14, subtitulo: 'Últimos 14 días' },
    { val: 'mes', label: 'Mes', cantidad: 6, subtitulo: 'Últimos 6 meses' },
    { val: 'anio', label: 'Año', cantidad: 5, subtitulo: 'Últimos 5 años' },
];

const CANTIDAD_POR_PERIODO = { dia: 14, mes: 6, anio: 5 };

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

const normalizarFecha = (val) => {
    if (!val) return null;
    try {
        return new Date(val).toISOString().split('T')[0];
    } catch {
        return null;
    }
};

const extraerNombreCliente = (obj, profundidad = 0) => {
    if (!obj || typeof obj !== 'object' || profundidad > 4) return null;

    const camposDirectos = [
        obj.cliente_nombre, obj.nombre_cliente, obj.nombre_del_cliente,
        obj.cliente_nombre_completo, obj.cliente_full_name, obj.cliente_display,
        obj.cliente_display_name, obj.nombre_comercial, obj.razon_social_cliente,
        obj.razon_social, obj.usuario_nombre, obj.cliente_username,
        obj.solicitante_nombre, obj.contratante_nombre, obj.propietario_nombre,
        obj.cliente_str, obj.full_name,
    ];
    for (const val of camposDirectos) {
        if (typeof val === 'string' && val.trim() && val.trim() !== 'None' && val.trim() !== 'null') {
            return val.trim();
        }
    }

    if (typeof obj.cliente === 'string') {
        const s = obj.cliente.trim();
        if (s && !/^\d+$/.test(s) && s !== 'None' && s !== 'null') return s;
    }

    if (obj.cliente && typeof obj.cliente === 'object') {
        const c = obj.cliente;
        const n = c.nombre_completo || c.nombre || c.razon_social || c.username ||
            (c.first_name ? `${c.first_name} ${c.last_name || ''}`.trim() : null) ||
            c.email || c.display_name;
        if (typeof n === 'string' && n.trim()) return n.trim();
    }

    if (obj.usuario && typeof obj.usuario === 'object') {
        const u = obj.usuario;
        const n = u.nombre_completo || u.nombre || u.username ||
            (u.first_name ? `${u.first_name} ${u.last_name || ''}`.trim() : null) ||
            u.email;
        if (typeof n === 'string' && n.trim()) return n.trim();
    }

    if (obj.mision && typeof obj.mision === 'object') {
        const n = extraerNombreCliente(obj.mision, profundidad + 1);
        if (n) return n;
    }
    if (obj.servicio && typeof obj.servicio === 'object') {
        const n = extraerNombreCliente(obj.servicio, profundidad + 1);
        if (n) return n;
    }
    if (obj.cliente_info) {
        const n = extraerNombreCliente(obj.cliente_info, profundidad + 1);
        if (n) return n;
    }
    if (obj.datos_cliente) {
        const n = extraerNombreCliente(obj.datos_cliente, profundidad + 1);
        if (n) return n;
    }

    return null;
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

export default function PilotoDashboard() {
    const { usuario } = useSesion();
    const [mainMode, setMainMode] = useState('PERSONAL');
    const [categoriaActiva, setCategoriaActiva] = useState(null);
    const [periodo, setPeriodo] = useState('mes');
    const [resumen, setResumen] = useState({ modo: 'PERSONAL', categorias: [] });
    const [misiones, setMisiones] = useState([]);
    const [facturacion, setFacturacion] = useState([]);
    const [historial, setHistorial] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const handleModeChange = (mode) => {
        setMainMode(mode);
        if (mode !== 'TERCEROS') {
            setFacturacion([]);
            setHistorial([]);
        }
    };

    const cargarTodo = useCallback(async (esManual = false) => {
        if (esManual) setActualizando(true);
        else setCargando(true);

        const [resumenData, misionesData] = await Promise.all([
            authFetch(`/pilotos/misiones/resumen/?modo=${mainMode}`),
            authFetch(`/pilotos/misiones/?tipo_mision=${mainMode}`),
        ]);

        if (resumenData) {
            setResumen(resumenData);
            setCategoriaActiva(prev => {
                const existe = resumenData.categorias?.some(c => c.id === prev);
                return existe ? prev : (resumenData.categorias?.[0]?.id || null);
            });
        } else {
            setResumen({ modo: mainMode, categorias: [] });
            setCategoriaActiva(null);
        }

        const listaMisiones = Array.isArray(misionesData) ? misionesData : (misionesData?.results || []);
        setMisiones(listaMisiones);

        if (mainMode === 'TERCEROS') {
            const [factData, histData] = await Promise.all([
                authFetch('/pilotos/misiones/facturacion/'),
                authFetch('/pilotos/misiones/historial/'),
            ]);
            const listaFact = Array.isArray(factData) ? factData : (factData?.results || []);
            const listaHist = Array.isArray(histData) ? histData : (histData?.results || []);

            setFacturacion(
                listaFact.filter(
                    (r) => (r.estado === 'COMPLETADA' || r.estado === undefined) && esServicioDeVuelo(r)
                )
            );
            setHistorial(listaHist.filter(esServicioDeVuelo));
        }

        setUltimaActualizacion(new Date());
        setCargando(false);
        setActualizando(false);
    }, [mainMode]);

    useEffect(() => {
        cargarTodo(false);
    }, [cargarTodo]);

    const categorias = useMemo(() => resumen.categorias || [], [resumen.categorias]);
    const completadas = useMemo(() => misiones.filter((m) => m.estado === 'COMPLETADA'), [misiones]);

    const distribucionEstados = useMemo(() => {
        const conteo = {};
        for (const m of misiones) {
            const est = m.estado || 'PENDIENTE';
            conteo[est] = (conteo[est] || 0) + 1;
        }
        return Object.entries(conteo).map(([key, value]) => ({
            name: ESTADOS_MISION[key]?.label || key,
            value,
            color: ESTADOS_MISION[key]?.color || '#64748b',
        }));
    }, [misiones]);

    const metricasHistorial = useMemo(() => {
        const calificados = historial.filter(tieneCalificacion);
        const suma = calificados.reduce((acc, item) => acc + Number(item.calificacion), 0);
        const promedio = calificados.length > 0 ? (suma / calificados.length).toFixed(1) : '0.0';
        const pctCalificados = historial.length > 0 ? Math.round((calificados.length / historial.length) * 100) : 0;

        const porEstrella = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        for (const item of calificados) {
            const c = Math.round(Number(item.calificacion));
            if (porEstrella[c] !== undefined) porEstrella[c] += 1;
        }
        const estrellasChart = [5, 4, 3, 2, 1].map((e) => ({ name: `${e}★`, value: porEstrella[e] }));

        return {
            promedio,
            totalCalificados: calificados.length,
            totalServicios: historial.length,
            pctCalificados,
            estrellasChart,
        };
    }, [historial]);

    const resumenFacturacion = useMemo(() => {
        const monto = facturacion.reduce((s, r) => s + safeNum(r.monto), 0);
        const horasFacturadas = facturacion.reduce((s, r) => s + safeNum(r.horas), 0);
        return {
            monto,
            horasFacturadas,
            serviciosFacturados: facturacion.length,
        };
    }, [facturacion]);

    const clientePorMision = useMemo(() => {
        const map = {};
        for (const h of historial) {
            if (h.id === undefined || h.id === null) continue;
            const nombre = extraerNombreCliente(h);
            if (nombre) map[h.id] = nombre;
        }
        for (const m of misiones) {
            if (m.id === undefined || m.id === null || map[m.id]) continue;
            const nombre = extraerNombreCliente(m);
            if (nombre) map[m.id] = nombre;
        }
        return map;
    }, [historial, misiones]);

    const clientePorFechaCategoria = useMemo(() => {
        const map = {};
        for (const h of historial) {
            const nombre = extraerNombreCliente(h);
            if (!nombre) continue;
            const fecha = normalizarFecha(h.fecha_programada || h.fecha_cierre || h.fecha);
            const cat = normalizarCategoria(h.tipo_servicio || h.categoria || '');
            if (!fecha || !cat) continue;
            const key = `${fecha}|${cat}`;
            if (!map[key]) map[key] = [];
            map[key].push(nombre);
        }
        return map;
    }, [historial]);

    const globalData = useMemo(() => {
        let gHoras = 0, gCapturas = 0, gDistancia = 0, gFacturacion = 0, gMisiones = completadas.length;
        for (const m of completadas) {
            gHoras += getHoras(m);
            gCapturas += safeNum(m.capturas_generadas);
            gDistancia += safeNum(m.distancia_km);
        }
        for (const f of facturacion) {
            gFacturacion += safeNum(f.monto);
        }
        return { gHoras, gCapturas, gDistancia, gFacturacion, gMisiones };
    }, [completadas, facturacion]);

    const reputacionGlobal = useMemo(() => {
        if (metricasHistorial.totalCalificados > 0) {
            return metricasHistorial.promedio;
        }
        if (resumen.reputacion !== undefined && resumen.reputacion !== null) {
            return Number(resumen.reputacion).toFixed(1);
        }
        const validReps = categorias.map(c => c.metricas?.reputacion).filter(r => r !== null && r !== undefined && r !== '');
        if (validReps.length > 0) {
            const sum = validReps.reduce((a, b) => a + Number(b), 0);
            return (sum / validReps.length).toFixed(1);
        }
        return '—';
    }, [resumen, categorias, metricasHistorial]);

    const pctCompletadas = useMemo(() => {
        if (misiones.length === 0) return 0;
        return Math.round((completadas.length / misiones.length) * 100);
    }, [misiones.length, completadas.length]);

    const pieGlobal = useMemo(() => {
        const mapa = {};
        for (const m of completadas) {
            const cat = formatearCategoria(m.categoria || 'Otros');
            mapa[cat] = (mapa[cat] || 0) + 1;
        }
        return Object.entries(mapa).map(([name, value]) => ({ name, value }));
    }, [completadas]);

    const ingresosPorServicio = useMemo(() => {
        const mapa = {};
        for (const f of facturacion) {
            const cat = formatearCategoria(f.categoria || 'Otros');
            mapa[cat] = (mapa[cat] || 0) + safeNum(f.monto);
        }
        return Object.entries(mapa)
            .map(([name, value]) => ({ name, value: Math.round(value) }))
            .sort((a, b) => b.value - a.value);
    }, [facturacion]);

    const tendenciaGlobal = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map((p) => [p.key, { label: p.label, misiones: 0, facturacion: 0 }]));
        for (const m of completadas) {
            if (!m.fecha_cierre) continue;
            const k = keyFecha(m.fecha_cierre, periodo);
            if (k && mapa[k]) mapa[k].misiones += 1;
        }
        for (const f of facturacion) {
            if (!f.fecha) continue;
            const k = keyFecha(`${f.fecha}T00:00:00`, periodo);
            if (k && mapa[k]) mapa[k].facturacion += safeNum(f.monto);
        }
        return periodos.map((p) => mapa[p.key]);
    }, [completadas, facturacion, periodo]);

    const radarGlobal = useMemo(() => {
        const mapa = {};
        for (const m of completadas) {
            const cat = formatearCategoria(m.categoria || 'Otros');
            if (!mapa[cat]) mapa[cat] = { categoria: cat, misiones: 0, horas: 0, capturas: 0 };
            mapa[cat].misiones += 1;
            mapa[cat].horas += getHoras(m);
            mapa[cat].capturas += safeNum(m.capturas_generadas);
        }
        const arr = Object.values(mapa);
        if (arr.length === 0) return [];
        const maxM = Math.max(...arr.map(a => a.misiones), 1);
        const maxH = Math.max(...arr.map(a => a.horas), 1);
        const maxC = Math.max(...arr.map(a => a.capturas), 1);
        return arr.map(a => ({
            subject: a.categoria,
            Misiones: Math.round((a.misiones / maxM) * 100),
            Horas: Math.round((a.horas / maxH) * 100),
            Capturas: Math.round((a.capturas / maxC) * 100),
        }));
    }, [completadas]);

    const topDronesGlobal = useMemo(() => {
        const mapa = {};
        for (const m of completadas) {
            const key = m.dron_asignado || 'Sin asignar';
            mapa[key] = (mapa[key] || 0) + 1;
        }
        return Object.entries(mapa)
            .map(([nombre, misiones]) => ({ nombre, misiones }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [completadas]);

    const topServiciosGlobal = useMemo(() => {
        return ingresosPorServicio.slice(0, 5).map(item => ({ nombre: item.name, monto: item.value }));
    }, [ingresosPorServicio]);

    const actividadSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        for (const m of completadas) {
            const fecha = m.fecha_cierre || m.fecha_programada || m.fecha_creacion;
            if (!fecha) continue;
            const d = new Date(fecha);
            if (isNaN(d.getTime())) continue;
            counts[d.getDay()] += 1;
        }
        return [1, 2, 3, 4, 5, 6, 0].map((i) => ({ name: DIAS_SEMANA[i], value: counts[i] }));
    }, [completadas]);

    const ingresosSemanal = useMemo(() => {
        const counts = [0, 0, 0, 0, 0, 0, 0];
        for (const f of facturacion) {
            if (!f.fecha) continue;
            const d = new Date(`${String(f.fecha).slice(0, 10)}T00:00:00`);
            if (isNaN(d.getTime())) continue;
            counts[d.getDay()] += safeNum(f.monto);
        }
        return [1, 2, 3, 4, 5, 6, 0].map((i) => ({ name: DIAS_SEMANA[i], value: Math.round(counts[i]) }));
    }, [facturacion]);

    const topUbicacionesGlobal = useMemo(() => {
        const mapa = {};
        for (const m of completadas) {
            const raw = m.ubicacion;
            const key = raw && String(raw).trim() ? String(raw).trim() : 'Sin especificar';
            mapa[key] = (mapa[key] || 0) + 1;
        }
        return Object.entries(mapa)
            .map(([nombre, misiones]) => ({ nombre, misiones }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 6);
    }, [completadas]);

    const filtradas = useMemo(() => {
        if (!categoriaActiva) return [];
        const objetivo = normalizarCategoria(categoriaActiva);
        return completadas.filter(m => {
            const valor = m.categoria || m.tipo_servicio || m.tipo_mision || m.categoria_servicio || '';
            return normalizarCategoria(valor) === objetivo;
        });
    }, [completadas, categoriaActiva]);

    const facturacionFiltrada = useMemo(() => {
        if (!categoriaActiva) return [];
        const objetivo = normalizarCategoria(categoriaActiva);
        return facturacion.filter(f => {
            const valor = f.categoria || f.tipo_servicio || f.categoria_servicio || '';
            return normalizarCategoria(valor) === objetivo;
        });
    }, [facturacion, categoriaActiva]);

    const tendenciaFiltrada = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map((p) => [p.key, { label: p.label, misiones: 0, facturacion: 0 }]));
        for (const m of filtradas) {
            if (!m.fecha_cierre) continue;
            const k = keyFecha(m.fecha_cierre, periodo);
            if (k && mapa[k]) mapa[k].misiones += 1;
        }
        for (const f of facturacionFiltrada) {
            if (!f.fecha) continue;
            const k = keyFecha(`${f.fecha}T00:00:00`, periodo);
            if (k && mapa[k]) mapa[k].facturacion += safeNum(f.monto);
        }
        return periodos.map((p) => mapa[p.key]);
    }, [filtradas, facturacionFiltrada, periodo]);

    const metricasFiltradas = useMemo(() => {
        let horas = 0, capturas = 0, distancia = 0;
        for (const m of filtradas) {
            horas += getHoras(m);
            capturas += safeNum(m.capturas_generadas);
            distancia += safeNum(m.distancia_km);
        }
        const items = [
            { name: 'Horas', value: Number(horas.toFixed(1)), unidad: 'h' },
            { name: 'Capturas', value: capturas, unidad: '' },
            { name: 'Distancia', value: Number(distancia.toFixed(1)), unidad: 'km' },
        ].filter(item => item.value > 0);
        if (items.length === 0 && filtradas.length > 0) {
            return [{ name: 'Misiones', value: filtradas.length, unidad: '' }];
        }
        return items;
    }, [filtradas]);

    const radarFiltrado = useMemo(() => {
        const catMisiones = filtradas.length;
        const catHoras = filtradas.reduce((s, m) => s + getHoras(m), 0);
        const catFacturacion = facturacionFiltrada.reduce((s, f) => s + safeNum(f.monto), 0);
        return [
            { subject: 'Misiones', cat: catMisiones, global: globalData.gMisiones },
            { subject: 'Horas', cat: catHoras, global: globalData.gHoras },
            { subject: 'Ingresos', cat: catFacturacion, global: globalData.gFacturacion }
        ].map(item => ({
            ...item,
            cat: item.global > 0 ? Math.round((item.cat / item.global) * 100) : 0,
            global: 100
        }));
    }, [filtradas, facturacionFiltrada, globalData]);

    const topDronesFiltrado = useMemo(() => {
        const mapa = {};
        for (const m of filtradas) {
            const key = m.dron_asignado || 'Sin asignar';
            mapa[key] = (mapa[key] || 0) + 1;
        }
        return Object.entries(mapa)
            .map(([nombre, misiones]) => ({ nombre, misiones }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [filtradas]);

    const topClientesFiltrado = useMemo(() => {
        const mapa = {};
        for (const f of facturacionFiltrada) {
            let nombre = extraerNombreCliente(f);

            if (!nombre) {
                let mid = f.mision_id;
                if ((mid === undefined || mid === null) && f.mision !== undefined && f.mision !== null) {
                    mid = typeof f.mision === 'object' ? f.mision.id : f.mision;
                }
                if (mid !== undefined && mid !== null && clientePorMision[mid]) {
                    nombre = clientePorMision[mid];
                }
            }

            if (!nombre && f.fecha) {
                const fechaF = normalizarFecha(f.fecha);
                const catF = normalizarCategoria(f.categoria || '');
                if (fechaF && catF) {
                    const candidatos = clientePorFechaCategoria[`${fechaF}|${catF}`] || [];
                    if (candidatos.length === 1) {
                        nombre = candidatos[0];
                    }
                }
            }

            if (!nombre && typeof f.referencia === 'string') {
                const ref = f.referencia.trim();
                if (ref && !/hora aproximada/i.test(ref) && !/^(servicio|misión|mision):/i.test(ref)) {
                    if (/[a-záéíóúñ]/i.test(ref) && ref.length < 80) {
                        nombre = ref;
                    }
                }
            }

            if (!nombre) nombre = 'Cliente General';

            mapa[nombre] = (mapa[nombre] || 0) + safeNum(f.monto);
        }
        return Object.entries(mapa)
            .map(([nombre, monto]) => ({ nombre, monto: Math.round(monto) }))
            .sort((a, b) => b.monto - a.monto)
            .slice(0, 5);
    }, [facturacionFiltrada, clientePorMision, clientePorFechaCategoria]);

    const estadosCategoria = useMemo(() => {
        if (!categoriaActiva) return [];
        const objetivo = normalizarCategoria(categoriaActiva);
        const enCategoria = misiones.filter((m) => {
            const valor = m.categoria || m.tipo_servicio || m.tipo_mision || m.categoria_servicio || '';
            return normalizarCategoria(valor) === objetivo;
        });
        const conteo = {};
        for (const m of enCategoria) {
            const est = m.estado || 'PENDIENTE';
            conteo[est] = (conteo[est] || 0) + 1;
        }
        return Object.entries(conteo).map(([key, value]) => ({
            name: ESTADOS_MISION[key]?.label || key,
            value,
            color: ESTADOS_MISION[key]?.color || '#64748b',
        }));
    }, [misiones, categoriaActiva]);

    const topUbicacionesCategoria = useMemo(() => {
        const mapa = {};
        for (const m of filtradas) {
            const raw = m.ubicacion;
            const key = raw && String(raw).trim() ? String(raw).trim() : 'Sin especificar';
            mapa[key] = (mapa[key] || 0) + 1;
        }
        return Object.entries(mapa)
            .map(([nombre, misiones]) => ({ nombre, misiones }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [filtradas]);

    const ingresosPorUbicacion = useMemo(() => {
        const mapa = {};
        const ubicPorMision = {};
        for (const m of misiones) {
            if (m.id !== undefined && m.id !== null && m.ubicacion) {
                ubicPorMision[m.id] = String(m.ubicacion).trim();
            }
        }
        for (const f of facturacionFiltrada) {
            let mid = f.mision_id;
            if ((mid === undefined || mid === null) && f.mision !== undefined && f.mision !== null) {
                mid = typeof f.mision === 'object' ? f.mision.id : f.mision;
            }
            const ubic = (mid !== undefined && mid !== null && ubicPorMision[mid]) ? ubicPorMision[mid] : 'Sin ubicación';
            mapa[ubic] = (mapa[ubic] || 0) + safeNum(f.monto);
        }
        return Object.entries(mapa)
            .map(([nombre, monto]) => ({ nombre, monto: Math.round(monto) }))
            .sort((a, b) => b.monto - a.monto)
            .slice(0, 5);
    }, [facturacionFiltrada, misiones]);

    const tarjetas = useMemo(() => {
        if (mainMode === 'PERSONAL') {
            return [
                { titulo: 'Horas de Vuelo', valor: `${globalData.gHoras.toFixed(1)} h`, subtitulo: 'Tiempo total acumulado', icono: <Clock size={19} />, color: '#04c9a6' },
                { titulo: 'Capturas', valor: globalData.gCapturas.toLocaleString(), subtitulo: 'Fotografías generadas', icono: <Camera size={19} />, color: '#2dd2f6' },
                { titulo: 'Distancia', valor: `${globalData.gDistancia.toFixed(1)} km`, subtitulo: 'Recorrido aéreo', icono: <Map size={19} />, color: '#f1be26' },
                { titulo: 'Misiones', valor: globalData.gMisiones, subtitulo: `${pctCompletadas}% completadas (${misiones.length} total)`, icono: <Rocket size={19} />, color: '#3b82f6' },
            ];
        }
        return [
            { titulo: 'Ingresos Totales', valor: `L. ${resumenFacturacion.monto.toLocaleString()}`, subtitulo: `${resumenFacturacion.serviciosFacturados} servicios facturados`, icono: <DollarSign size={19} />, color: '#04c9a6' },
            { titulo: 'Misiones', valor: globalData.gMisiones, subtitulo: `${pctCompletadas}% completadas (${misiones.length} total)`, icono: <FileCheck size={19} />, color: '#2dd2f6' },
            { titulo: 'Horas Facturadas', valor: `${resumenFacturacion.horasFacturadas.toFixed(1)} h`, subtitulo: `${globalData.gHoras.toFixed(1)} h en bitácora`, icono: <Timer size={19} />, color: '#3b82f6' },
            { titulo: 'Reputación', valor: reputacionGlobal, subtitulo: `${metricasHistorial.totalCalificados} de ${metricasHistorial.totalServicios} calificados`, icono: <Star size={19} />, color: '#f1be26' },
        ];
    }, [mainMode, globalData, reputacionGlobal, pctCompletadas, misiones.length, resumenFacturacion, metricasHistorial]);

    const nombreCompleto = usuario?.first_name ? `${usuario.first_name} ${usuario.last_name || ''}`.trim() : 'Piloto';
    const subtituloPeriodo = PERIODOS.find(p => p.val === periodo)?.subtitulo || '';
    const tituloTendencia = mainMode === 'PERSONAL'
        ? `Misiones ${periodo === 'dia' ? 'Diarias' : periodo === 'mes' ? 'Mensuales' : 'Anuales'}`
        : `Ingresos ${periodo === 'dia' ? 'Diarios' : periodo === 'mes' ? 'Mensuales' : 'Anuales'}`;

    if (cargando && misiones.length === 0) {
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
                    Cargando métricas de vuelo...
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
                            color: '#04c9a6',
                            background: '#04c9a614',
                            padding: '4px 10px',
                            borderRadius: '999px',
                        }}>
                            <Award size={13} /> Panel de Piloto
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
                        {mainMode === 'PERSONAL'
                            ? 'Resumen analítico de tus vuelos personales, estados en bitácora y equipos.'
                            : 'Resumen comercial de facturación, historial de calificaciones y clientes.'}
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{
                        display: 'inline-flex',
                        background: 'var(--bg-color)',
                        borderRadius: '9px',
                        padding: '3px',
                        border: '1px solid var(--light-gray)',
                        gap: '2px',
                    }}>
                        <button
                            type="button"
                            onClick={() => handleModeChange('PERSONAL')}
                            style={{
                                padding: '7px 15px',
                                border: 'none',
                                borderRadius: '7px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '700',
                                background: mainMode === 'PERSONAL' ? 'var(--color-primary)' : 'transparent',
                                color: mainMode === 'PERSONAL' ? 'var(--white)' : 'var(--text-light)',
                                transition: 'all 0.18s ease',
                            }}
                        >
                            Uso Personal
                        </button>
                        <button
                            type="button"
                            onClick={() => handleModeChange('TERCEROS')}
                            style={{
                                padding: '7px 15px',
                                border: 'none',
                                borderRadius: '7px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontWeight: '700',
                                background: mainMode === 'TERCEROS' ? 'var(--color-primary)' : 'transparent',
                                color: mainMode === 'TERCEROS' ? 'var(--white)' : 'var(--text-light)',
                                transition: 'all 0.18s ease',
                            }}
                        >
                            Servicios a Terceros
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={() => cargarTodo(true)}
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
                                {t.titulo}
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
                                {t.icono}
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
                            {t.valor}
                        </h2>
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{t.subtitulo}</span>
                    </div>
                ))}
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: '20px',
            }}>
                <ChartCard
                    icono={<ClipboardList size={18} />}
                    titulo="Vuelos por Estado"
                    subtitulo="Operaciones en bitácora"
                    badge={`${misiones.length} vuelos`}
                    color="#3b82f6"
                >
                    {distribucionEstados.length === 0 ? (
                        <EstadoVacio mensaje="Sin vuelos registrados en la bitácora" />
                    ) : (
                        <ResponsiveContainer width="100%" height={240}>
                            <PieChart>
                                <Pie
                                    data={distribucionEstados}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="47%"
                                    outerRadius={84}
                                    innerRadius={54}
                                    paddingAngle={3}
                                >
                                    {distribucionEstados.map((entry, idx) => (
                                        <Cell key={idx} fill={entry.color} />
                                    ))}
                                </Pie>
                                <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                    {misiones.length}
                                </text>
                                <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                    Registros
                                </text>
                                <Tooltip content={<TooltipPersonalizado />} />
                                <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </ChartCard>

                {mainMode === 'TERCEROS' ? (
                    <ChartCard
                        icono={<Star size={18} />}
                        titulo="Calificaciones Recibidas"
                        subtitulo="Historial de valoraciones"
                        badge={`${metricasHistorial.promedio} ★ · ${metricasHistorial.pctCalificados}%`}
                        color="#f1be26"
                    >
                        {metricasHistorial.totalCalificados === 0 ? (
                            <EstadoVacio mensaje="Aún no hay servicios calificados en el historial" />
                        ) : (
                            <ResponsiveContainer width="100%" height={240}>
                                <BarChart data={metricasHistorial.estrellasChart} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                    <Bar dataKey="value" name="Servicios" fill="#f1be26" radius={[7, 7, 0, 0]} barSize={36} />
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </ChartCard>
                ) : (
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
                                    Efectividad de Vuelos
                                </h3>
                                <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                                    Misiones completadas frente al total registrado
                                </span>
                            </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', gap: '16px', flexWrap: 'wrap', padding: '12px 0' }}>
                            <AnilloProgreso porcentaje={pctCompletadas} color="#04c9a6" subLabel="Completadas" />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: '175px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: 'var(--text-light)' }}>Completadas</span>
                                    <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{completadas.length}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: 'var(--text-light)' }}>Total en bitácora</span>
                                    <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{misiones.length}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                    <span style={{ color: 'var(--text-light)' }}>Categorías activas</span>
                                    <strong style={{ color: 'var(--color-dark)', fontVariantNumeric: 'tabular-nums' }}>{categorias.length}</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {categorias.length === 0 ? (
                <div style={{
                    textAlign: 'center',
                    padding: '48px 24px',
                    background: 'var(--white)',
                    borderRadius: '14px',
                    border: '1px dashed var(--light-gray)',
                }}>
                    <Drone size={50} color="var(--light-gray)" style={{ margin: '0 auto 12px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '17px', marginBottom: '6px' }}>
                        Sin categorías de actividad en este modo
                    </h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '420px', margin: '0 auto', fontSize: '13px' }}>
                        Al registrar misiones en este modo, aquí se mostrarán los gráficos globales y por categoría.
                    </p>
                </div>
            ) : (
                <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        {mainMode === 'PERSONAL' ? (
                            <>
                                <ChartCard
                                    icono={<PieIcon size={18} />}
                                    titulo="Volumen por Categoría"
                                    subtitulo="Distribución global de misiones"
                                    badge={`${completadas.length} vuelos`}
                                    color="#a855f7"
                                >
                                    {pieGlobal.length === 0 ? (
                                        <EstadoVacio mensaje="Sin misiones completadas para distribuir" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <PieChart>
                                                <Pie
                                                    data={pieGlobal}
                                                    dataKey="value"
                                                    nameKey="name"
                                                    cx="50%"
                                                    cy="47%"
                                                    outerRadius={92}
                                                    innerRadius={58}
                                                    paddingAngle={4}
                                                >
                                                    {pieGlobal.map((_, idx) => <Cell key={idx} fill={COLORES[idx % COLORES.length]} />)}
                                                </Pie>
                                                <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                                    {completadas.length}
                                                </text>
                                                <text x="50%" y="53%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '11px', fill: 'var(--text-light)' }}>
                                                    Completadas
                                                </text>
                                                <Tooltip content={<TooltipPersonalizado />} />
                                                <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<TrendingUp size={18} />}
                                    titulo="Tendencia Global de Vuelos"
                                    subtitulo={subtituloPeriodo}
                                    color="#2dd2f6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height={265}>
                                        <AreaChart data={tendenciaGlobal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradGlobalVuelos" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.35} />
                                                    <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.0} />
                                                </linearGradient>
                                            </defs>
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Area
                                                type="monotone"
                                                dataKey="misiones"
                                                name="Misiones"
                                                stroke="#2dd2f6"
                                                fill="url(#gradGlobalVuelos)"
                                                strokeWidth={2.5}
                                                dot={{ r: 3.5, fill: '#2dd2f6', strokeWidth: 2, stroke: '#fff' }}
                                                activeDot={{ r: 5.5 }}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </ChartCard>

                                <ChartCard
                                    icono={<Target size={18} />}
                                    titulo="Rendimiento por Categoría"
                                    subtitulo="Comparativa normalizada (0-100)"
                                    color="#f02558"
                                >
                                    {radarGlobal.length === 0 ? (
                                        <EstadoVacio mensaje="Sin datos para radar comparativo" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <RadarChart outerRadius="70%" data={radarGlobal}>
                                                <PolarGrid stroke="#e2e8f0" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} />
                                                <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} domain={[0, 100]} />
                                                <Radar name="Misiones" dataKey="Misiones" stroke="#f02558" fill="#f02558" fillOpacity={0.18} />
                                                <Radar name="Horas" dataKey="Horas" stroke="#04c9a6" fill="#04c9a6" fillOpacity={0.18} />
                                                <Radar name="Capturas" dataKey="Capturas" stroke="#f1be26" fill="#f1be26" fillOpacity={0.18} />
                                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                                                <Tooltip content={<TooltipPersonalizado />} />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<Rocket size={18} />}
                                    titulo="Top 5 Drones Más Usados"
                                    subtitulo="Ranking global de equipos"
                                    color="#3b82f6"
                                >
                                    {topDronesGlobal.length === 0 ? (
                                        <EstadoVacio mensaje="Sin equipos registrados en misiones" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <BarChart data={topDronesGlobal} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                                <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                                <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                                                <Bar dataKey="misiones" name="Misiones" fill="#3b82f6" radius={[0, 7, 7, 0]} barSize={24} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>
                            </>
                        ) : (
                            <>
                                <ChartCard
                                    icono={<DollarSign size={18} />}
                                    titulo="Ingresos Totales por Servicio"
                                    subtitulo="Facturación acumulada global"
                                    color="#04c9a6"
                                >
                                    {ingresosPorServicio.length === 0 ? (
                                        <EstadoVacio mensaje="Sin facturación registrada" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <BarChart data={ingresosPorServicio} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                                <Bar dataKey="value" name="Ingresos (L)" fill="#04c9a6" radius={[7, 7, 0, 0]} barSize={38} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<TrendingUp size={18} />}
                                    titulo="Tendencia Global de Ingresos"
                                    subtitulo={subtituloPeriodo}
                                    color="#2dd2f6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height={265}>
                                        <AreaChart data={tendenciaGlobal} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradGlobalIngresos" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.35} />
                                                    <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.0} />
                                                </linearGradient>
                                            </defs>
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Area
                                                type="monotone"
                                                dataKey="facturacion"
                                                name="Facturación (L)"
                                                stroke="#2dd2f6"
                                                fill="url(#gradGlobalIngresos)"
                                                strokeWidth={2.5}
                                                dot={{ r: 3.5, fill: '#2dd2f6', strokeWidth: 2, stroke: '#fff' }}
                                                activeDot={{ r: 5.5 }}
                                            />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </ChartCard>

                                <ChartCard
                                    icono={<Target size={18} />}
                                    titulo="Rendimiento por Categoría"
                                    subtitulo="Comparativa normalizada (0-100)"
                                    color="#f02558"
                                >
                                    {radarGlobal.length === 0 ? (
                                        <EstadoVacio mensaje="Sin datos para radar comparativo" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <RadarChart outerRadius="70%" data={radarGlobal}>
                                                <PolarGrid stroke="#e2e8f0" />
                                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} />
                                                <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} domain={[0, 100]} />
                                                <Radar name="Misiones" dataKey="Misiones" stroke="#f02558" fill="#f02558" fillOpacity={0.18} />
                                                <Radar name="Horas" dataKey="Horas" stroke="#04c9a6" fill="#04c9a6" fillOpacity={0.18} />
                                                <Radar name="Capturas" dataKey="Capturas" stroke="#f1be26" fill="#f1be26" fillOpacity={0.18} />
                                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                                                <Tooltip content={<TooltipPersonalizado />} />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>

                                <ChartCard
                                    icono={<Layers size={18} />}
                                    titulo="Top 5 Servicios"
                                    subtitulo="Ranking global por ingresos"
                                    color="#3b82f6"
                                >
                                    {topServiciosGlobal.length === 0 ? (
                                        <EstadoVacio mensaje="Sin servicios con facturación" />
                                    ) : (
                                        <ResponsiveContainer width="100%" height={265}>
                                            <BarChart data={topServiciosGlobal} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                                <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                                <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                                                <Bar dataKey="monto" name="Monto (L)" fill="#3b82f6" radius={[0, 7, 7, 0]} barSize={24} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    )}
                                </ChartCard>
                            </>
                        )}

                        {mainMode === 'PERSONAL' ? (
                            <ChartCard
                                icono={<BarChart3 size={18} />}
                                titulo="Actividad por Día de Semana"
                                subtitulo="Distribución de vuelos completados"
                                badge={`${completadas.length} total`}
                                color="#04c9a6"
                            >
                                {completadas.length === 0 ? (
                                    <EstadoVacio mensaje="Sin vuelos completados aún" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={actividadSemanal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                            <Bar dataKey="value" name="Vuelos" radius={[7, 7, 0, 0]} barSize={32}>
                                                {actividadSemanal.map((entry, idx) => (
                                                    <Cell key={idx} fill={entry.value > 0 ? '#04c9a6' : '#cbd5e1'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        ) : (
                            <ChartCard
                                icono={<BarChart3 size={18} />}
                                titulo="Ingresos por Día de Semana"
                                subtitulo="Distribución de facturación"
                                badge={`L. ${resumenFacturacion.monto.toLocaleString()}`}
                                color="#04c9a6"
                            >
                                {facturacion.length === 0 ? (
                                    <EstadoVacio mensaje="Sin facturación registrada aún" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={ingresosSemanal} margin={{ top: 10, right: 14, left: -14, bottom: 0 }}>
                                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.06)' }} />
                                            <Bar dataKey="value" name="Ingresos (L)" radius={[7, 7, 0, 0]} barSize={32}>
                                                {ingresosSemanal.map((entry, idx) => (
                                                    <Cell key={idx} fill={entry.value > 0 ? '#04c9a6' : '#cbd5e1'} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        )}

                        <ChartCard
                            icono={<Map size={18} />}
                            titulo="Top Ubicaciones"
                            subtitulo="Zonas con mayor actividad operativa"
                            color="#f1be26"
                        >
                            {topUbicacionesGlobal.length === 0 ? (
                                <EstadoVacio mensaje="Sin ubicaciones registradas" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={topUbicacionesGlobal} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                        <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                        <Bar dataKey="misiones" name="Vuelos" fill="#f1be26" radius={[0, 7, 7, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>
                    </div>

                    <div style={{
                        background: 'var(--white)',
                        padding: '18px 22px',
                        borderRadius: '14px',
                        border: '1px solid var(--light-gray)',
                        boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px',
                    }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
                            <div>
                                <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-light)' }}>
                                    Detalle por Categoría
                                </span>
                                <h3 style={{ margin: '3px 0', fontSize: '17px', fontWeight: '800', color: 'var(--color-dark)' }}>
                                    {formatearCategoria(categoriaActiva)}
                                </h3>
                                <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-light)' }}>
                                    {filtradas.length} misiones completadas en esta categoría frente a {globalData.gMisiones} globales.
                                </p>
                            </div>
                            <AnilloProgreso
                                porcentaje={globalData.gMisiones > 0 ? Math.round((filtradas.length / globalData.gMisiones) * 100) : 0}
                                color="#04c9a6"
                                subLabel="Del total"
                            />
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '4px' }}>
                            {categorias.map((cat) => {
                                const Icono = iconoDe(cat.id);
                                const activa = categoriaActiva === cat.id;
                                return (
                                    <button
                                        key={cat.id}
                                        type="button"
                                        onClick={() => setCategoriaActiva(cat.id)}
                                        style={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '7px',
                                            padding: '7px 14px',
                                            fontSize: '12px',
                                            fontWeight: '700',
                                            borderRadius: '999px',
                                            cursor: 'pointer',
                                            background: activa ? 'var(--color-primary)' : 'var(--bg-color)',
                                            border: activa ? '1.5px solid var(--color-primary)' : '1.5px solid var(--light-gray)',
                                            color: activa ? 'var(--white)' : 'var(--text-light)',
                                            transition: 'all 0.18s ease',
                                        }}
                                    >
                                        <Icono size={13} /> {formatearCategoria(cat.id)}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
                        <ChartCard
                            icono={<BarChart3 size={18} />}
                            titulo={tituloTendencia}
                            subtitulo={`Evolución de ${formatearCategoria(categoriaActiva)}`}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <BarChart data={tendenciaFiltrada} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(45, 210, 246, 0.06)' }} />
                                    <Bar
                                        dataKey={mainMode === 'PERSONAL' ? 'misiones' : 'facturacion'}
                                        name={mainMode === 'PERSONAL' ? 'Misiones' : 'Facturación (L)'}
                                        fill="#2dd2f6"
                                        radius={[7, 7, 0, 0]}
                                        barSize={36}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<BarChart3 size={18} />}
                            titulo="Distribución de Métricas"
                            subtitulo={`Totales de ${formatearCategoria(categoriaActiva)}`}
                            color="#f1be26"
                        >
                            {metricasFiltradas.length === 0 ? (
                                <EstadoVacio mensaje="Sin métricas registradas para esta categoría" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <BarChart data={metricasFiltradas} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: '700' }} axisLine={false} tickLine={false} width={90} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                        <Bar dataKey="value" name="Total" radius={[0, 7, 7, 0]} barSize={30}>
                                            {metricasFiltradas.map((entry, idx) => (
                                                <Cell key={idx} fill={COLORES_METRICA[entry.name] || COLORES[idx % COLORES.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard
                            icono={<Target size={18} />}
                            titulo="Comparativa de la Categoría"
                            subtitulo="Rendimiento vs Total Global"
                            color="#f02558"
                        >
                            <ResponsiveContainer width="100%" height={265}>
                                <RadarChart outerRadius="70%" data={radarFiltrado}>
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

                        {mainMode === 'PERSONAL' ? (
                            <ChartCard
                                icono={<Rocket size={18} />}
                                titulo="Top 5 Drones"
                                subtitulo="Equipos más usados en esta categoría"
                                color="#3b82f6"
                            >
                                {topDronesFiltrado.length === 0 ? (
                                    <EstadoVacio mensaje="Sin equipos en esta categoría" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={topDronesFiltrado} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                                            <Bar dataKey="misiones" name="Misiones" fill="#3b82f6" radius={[0, 7, 7, 0]} barSize={24} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        ) : (
                            <ChartCard
                                icono={<Users size={18} />}
                                titulo="Top 5 Clientes"
                                subtitulo="Mejores clientes en esta categoría"
                                color="#3b82f6"
                            >
                                {topClientesFiltrado.length === 0 ? (
                                    <EstadoVacio mensaje="Sin clientes facturados en esta categoría" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={topClientesFiltrado} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={120} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(59, 130, 246, 0.06)' }} />
                                            <Bar dataKey="monto" name="Monto (L)" fill="#3b82f6" radius={[0, 7, 7, 0]} barSize={24} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        )}

                        <ChartCard
                            icono={<PieIcon size={18} />}
                            titulo="Estados de la Categoría"
                            subtitulo={`Bitácora de ${formatearCategoria(categoriaActiva)}`}
                            badge={`${estadosCategoria.reduce((s, e) => s + e.value, 0)} registros`}
                            color="#a855f7"
                        >
                            {estadosCategoria.length === 0 ? (
                                <EstadoVacio mensaje="Sin registros en esta categoría" />
                            ) : (
                                <ResponsiveContainer width="100%" height={265}>
                                    <PieChart>
                                        <Pie
                                            data={estadosCategoria}
                                            dataKey="value"
                                            nameKey="name"
                                            cx="50%"
                                            cy="47%"
                                            outerRadius={92}
                                            innerRadius={58}
                                            paddingAngle={4}
                                        >
                                            {estadosCategoria.map((entry, idx) => (
                                                <Cell key={idx} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <text x="50%" y="45%" textAnchor="middle" dominantBaseline="central" style={{ fontSize: '20px', fontWeight: '800', fill: 'var(--color-dark)' }}>
                                            {estadosCategoria.reduce((s, e) => s + e.value, 0)}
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

                        {mainMode === 'PERSONAL' ? (
                            <ChartCard
                                icono={<Map size={18} />}
                                titulo="Top 5 Ubicaciones"
                                subtitulo="Zonas más frecuentes en esta categoría"
                                color="#f1be26"
                            >
                                {topUbicacionesCategoria.length === 0 ? (
                                    <EstadoVacio mensaje="Sin ubicaciones registradas" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={topUbicacionesCategoria} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                            <Bar dataKey="misiones" name="Vuelos" fill="#f1be26" radius={[0, 7, 7, 0]} barSize={24} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        ) : (
                            <ChartCard
                                icono={<Map size={18} />}
                                titulo="Ingresos por Ubicación"
                                subtitulo="Zonas con mayor facturación en esta categoría"
                                color="#f1be26"
                            >
                                {ingresosPorUbicacion.length === 0 ? (
                                    <EstadoVacio mensaje="Sin facturación por ubicación" />
                                ) : (
                                    <ResponsiveContainer width="100%" height={265}>
                                        <BarChart data={ingresosPorUbicacion} layout="vertical" margin={{ top: 8, right: 20, left: 10, bottom: 0 }}>
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} width={130} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                            <Bar dataKey="monto" name="Monto (L)" fill="#f1be26" radius={[0, 7, 7, 0]} barSize={24} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                )}
                            </ChartCard>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}