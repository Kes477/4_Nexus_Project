import { useState, useEffect, useMemo } from 'react';
import { Camera, Home, Zap, Video, Compass, Sprout, Factory, Film, Mountain, Eye, Clock, Map, Rocket, DollarSign, FileCheck, Timer, Star, Drone, BarChart3, PieChart as PieIcon, TrendingUp, Layers, Target, Loader2, Users } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { SectionHeading } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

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

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#2c365e', '#a855f7'];

const COLORES_METRICA = { Horas: '#04c9a6', Capturas: '#2dd2f6', Distancia: '#f1be26', Misiones: '#f02558' };

const getHoras = (m) => {
    if (!m.fecha_cierre || !m.fecha_creacion) return 0;
    const diff = (new Date(m.fecha_cierre) - new Date(m.fecha_creacion)) / 3600000;
    return Number.isFinite(diff) && diff > 0 ? diff : 0;
};

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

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
            background: 'var(--white)', border: '1px solid var(--light-gray)',
            borderRadius: '8px', padding: '10px 14px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)', fontSize: '12px',
        }}>
            {label && <p style={{ margin: '0 0 6px 0', fontWeight: 'bold', color: 'var(--color-dark)' }}>{label}</p>}
            {payload.map((item, idx) => (
                <p key={idx} style={{ margin: 0, color: item.color || item.fill, fontWeight: '600' }}>
                    {item.name}: {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
                </p>
            ))}
        </div>
    );
};

const PeriodoSelector = ({ periodo, onChange }) => (
    <div style={{ display: 'flex', background: 'var(--bg-color)', borderRadius: '6px', padding: '2px', border: '1px solid var(--light-gray)' }}>
        {PERIODOS.map(p => (
            <button
                key={p.val}
                onClick={() => onChange(p.val)}
                style={{
                    padding: '4px 10px',
                    border: 'none',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    background: periodo === p.val ? 'var(--color-primary)' : 'transparent',
                    color: periodo === p.val ? 'var(--white)' : 'var(--text-light)',
                    transition: 'all 0.2s',
                }}
            >
                {p.label}
            </button>
        ))}
    </div>
);

const ChartCard = ({ icono, titulo, subtitulo, children, color = '#04c9a6', acciones }) => (
    <div style={{
        background: 'var(--white)', padding: '24px', borderRadius: '12px',
        border: '1px solid var(--light-gray)', boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        display: 'flex', flexDirection: 'column', height: '100%'
    }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: `${color}1a`, color: color, padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {icono}
                </div>
                <div>
                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>{titulo}</h3>
                    {subtitulo && <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>{subtitulo}</span>}
                </div>
            </div>
            {acciones}
        </div>
        <div style={{ flex: 1, minHeight: '300px' }}>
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

    const handleModeChange = (mode) => {
        setMainMode(mode);
        if (mode !== 'TERCEROS') {
            setFacturacion([]);
            setHistorial([]);
        }
    };

    useEffect(() => {
        let isMounted = true;
        const cargar = async () => {
            setCargando(true);
            const data = await authFetch(`/pilotos/misiones/resumen/?modo=${mainMode}`);
            if (!isMounted) return;
            if (data) {
                setResumen(data);
                setCategoriaActiva(data.categorias?.[0]?.id || null);
            } else {
                setResumen({ modo: mainMode, categorias: [] });
                setCategoriaActiva(null);
            }
            setCargando(false);
        };
        cargar();
        return () => { isMounted = false; };
    }, [mainMode]);

    useEffect(() => {
        let isMounted = true;
        const cargar = async () => {
            const data = await authFetch(`/pilotos/misiones/?tipo_mision=${mainMode}`);
            if (!isMounted) return;
            setMisiones(Array.isArray(data) ? data : (data?.results || []));
        };
        cargar();
        return () => { isMounted = false; };
    }, [mainMode]);

    useEffect(() => {
        if (mainMode !== 'TERCEROS') return;
        let isMounted = true;
        const cargar = async () => {
            const [factData, histData] = await Promise.all([
                authFetch('/pilotos/misiones/facturacion/'),
                authFetch('/pilotos/misiones/historial/'),
            ]);
            if (!isMounted) return;
            setFacturacion(Array.isArray(factData) ? factData : []);
            setHistorial(Array.isArray(histData) ? histData : (histData?.results || []));
        };
        cargar();
        return () => { isMounted = false; };
    }, [mainMode]);

    const categorias = useMemo(() => resumen.categorias || [], [resumen.categorias]);
    const completadas = useMemo(() => misiones.filter((m) => m.estado === 'COMPLETADA'), [misiones]);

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
        if (resumen.reputacion !== undefined && resumen.reputacion !== null) {
            return Number(resumen.reputacion).toFixed(1);
        }
        const validReps = categorias.map(c => c.metricas?.reputacion).filter(r => r !== null && r !== undefined && r !== '');
        if (validReps.length > 0) {
            const sum = validReps.reduce((a, b) => a + Number(b), 0);
            return (sum / validReps.length).toFixed(1);
        }
        return '—';
    }, [resumen, categorias]);

    const pieGlobal = useMemo(() => {
        const mapa = {};
        for (const m of completadas) {
            const cat = formatearCategoria(m.categoria || 'Otros');
            mapa[cat] = (mapa[cat] || 0) + 1;
        }
        return Object.entries(mapa).map(([name, value]) => ({ name, value }));
    }, [completadas]);

    const ingresosGlobalesPorServicio = useMemo(() => {
        const mapa = {};
        for (const f of facturacion) {
            const cat = formatearCategoria(f.categoria || 'Otros');
            mapa[cat] = (mapa[cat] || 0) + safeNum(f.monto);
        }
        return Object.entries(mapa).map(([name, value]) => ({ name, value: Math.round(value) })).sort((a, b) => b.value - a.value);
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
        return Object.entries(mapa).map(([nombre, misiones]) => ({ nombre, misiones })).sort((a, b) => b.misiones - a.misiones).slice(0, 5);
    }, [completadas]);

    const topServiciosGlobal = useMemo(() => {
        return [...ingresosGlobalesPorServicio].slice(0, 5).map(item => ({ nombre: item.name, monto: item.value }));
    }, [ingresosGlobalesPorServicio]);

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
        const mapa = Object.fromEntries(periodos.map((p) => [p.key, { label: p.label, misiones: 0, facturacion: 0, horas: 0 }]));
        for (const m of filtradas) {
            if (!m.fecha_cierre) continue;
            const k = keyFecha(m.fecha_cierre, periodo);
            if (k && mapa[k]) {
                mapa[k].misiones += 1;
                mapa[k].horas += getHoras(m);
            }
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
        return Object.entries(mapa).map(([nombre, misiones]) => ({ nombre, misiones })).sort((a, b) => b.misiones - a.misiones).slice(0, 5);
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

    const tarjetas = useMemo(() => {
        if (mainMode === 'PERSONAL') {
            return [
                { titulo: 'Horas de Vuelo', valor: `${globalData.gHoras.toFixed(1)} h`, subtitulo: 'Tiempo total', icono: <Clock size={20} />, color: '#04c9a6' },
                { titulo: 'Capturas', valor: globalData.gCapturas.toLocaleString(), subtitulo: 'Fotografías', icono: <Camera size={20} />, color: '#2dd2f6' },
                { titulo: 'Distancia', valor: `${globalData.gDistancia.toFixed(1)} km`, subtitulo: 'Recorrido', icono: <Map size={20} />, color: '#f1be26' },
                { titulo: 'Misiones', valor: globalData.gMisiones, subtitulo: 'Vuelos completados', icono: <Rocket size={20} />, color: '#2c365e' },
            ];
        }
        return [
            { titulo: 'Ingresos Totales', valor: `L. ${globalData.gFacturacion.toLocaleString()}`, subtitulo: 'Facturación global', icono: <DollarSign size={20} />, color: '#04c9a6' },
            { titulo: 'Misiones', valor: globalData.gMisiones, subtitulo: 'Servicios finalizados', icono: <FileCheck size={20} />, color: '#2dd2f6' },
            { titulo: 'Horas Comerciales', valor: `${globalData.gHoras.toFixed(1)} h`, subtitulo: 'Tiempo facturable', icono: <Timer size={20} />, color: '#2c365e' },
            { titulo: 'Reputación', valor: reputacionGlobal, subtitulo: 'Calificación promedio', icono: <Star size={20} />, color: '#f1be26' },
        ];
    }, [mainMode, globalData, reputacionGlobal]);

    const nombreCompleto = usuario?.first_name ? `${usuario.first_name} ${usuario.last_name || ''}`.trim() : 'Piloto';
    const subtituloPeriodo = PERIODOS.find(p => p.val === periodo)?.subtitulo || '';
    const tituloTendencia = mainMode === 'PERSONAL'
        ? `Misiones ${periodo === 'dia' ? 'Diarias' : periodo === 'mes' ? 'Mensuales' : 'Anuales'}`
        : `Ingresos ${periodo === 'dia' ? 'Diarios' : periodo === 'mes' ? 'Mensuales' : 'Anuales'}`;

    if (cargando && misiones.length === 0) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
                <Loader2 className="animate-spin" size={48} color="var(--color-primary)" />
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '20px', width: '100%', boxSizing: 'border-box' }}>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '28px', color: 'var(--color-dark)', fontWeight: '800' }}>
                        Bienvenido, {nombreCompleto}
                    </h1>
                    <p style={{ margin: '8px 0 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                        {mainMode === 'PERSONAL' ? 'Resumen analítico de tus vuelos.' : 'Resumen comercial de tus servicios.'}
                    </p>
                </div>
                <div style={{ display: 'flex', background: 'var(--bg-color)', borderRadius: '8px', padding: '4px', border: '1px solid var(--light-gray)' }}>
                    <button onClick={() => handleModeChange('PERSONAL')} style={{ padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', background: mainMode === 'PERSONAL' ? 'var(--color-primary)' : 'transparent', color: mainMode === 'PERSONAL' ? 'var(--white)' : 'var(--text-light)' }}>Uso Personal</button>
                    <button onClick={() => handleModeChange('TERCEROS')} style={{ padding: '8px 16px', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', background: mainMode === 'TERCEROS' ? 'var(--color-primary)' : 'transparent', color: mainMode === 'TERCEROS' ? 'var(--white)' : 'var(--text-light)' }}>Servicios a Terceros</button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                {tarjetas.map((t, i) => {
                    return (
                        <div key={i} style={{ background: 'var(--white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--light-gray)', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                                <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-light)', textTransform: 'uppercase' }}>{t.titulo}</span>
                                <div style={{ color: t.color, background: `${t.color}1a`, padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{t.icono}</div>
                            </div>
                            <h2 style={{ margin: '0 0 8px 0', fontSize: '28px', color: 'var(--color-dark)', fontWeight: '900' }}>{t.valor}</h2>
                            <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>{t.subtitulo}</span>
                        </div>
                    );
                })}
            </div>

            {categorias.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--white)', borderRadius: '12px', border: '1px dashed var(--light-gray)' }}>
                    <Drone size={64} color="var(--light-gray)" style={{ margin: '0 auto 20px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '20px', marginBottom: '8px' }}>Aún no tienes actividad</h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '400px', margin: '0 auto' }}>Cuando registres misiones, verás tus estadísticas aquí.</p>
                </div>
            ) : (
                <>
                    <SectionHeading title="Análisis Global de Actividad" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px', marginBottom: '20px' }}>

                        {mainMode === 'PERSONAL' ? (
                            <>
                                <ChartCard icono={<PieIcon size={20} />} titulo="Volumen por Categoría" subtitulo="Distribución global de misiones" color="#a855f7">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie data={pieGlobal} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} innerRadius={70} paddingAngle={4}>
                                                {pieGlobal.map((_, idx) => <Cell key={idx} fill={COLORES[idx % COLORES.length]} />)}
                                            </Pie>
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard
                                    icono={<TrendingUp size={20} />}
                                    titulo="Tendencia Global de Vuelos"
                                    subtitulo={subtituloPeriodo}
                                    color="#2dd2f6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={tendenciaGlobal} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradGlobalVuelos" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.8} />
                                                    <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.05} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Area type="monotone" dataKey="misiones" name="Misiones" stroke="#2dd2f6" fill="url(#gradGlobalVuelos)" strokeWidth={3} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard icono={<Target size={20} />} titulo="Rendimiento por Categoría" subtitulo="Comparativa normalizada (0-100)" color="#f02558">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RadarChart outerRadius={110} data={radarGlobal}>
                                            <PolarGrid stroke="#e2e8f0" />
                                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                                            <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                                            <Radar name="Misiones" dataKey="Misiones" stroke="#f02558" fill="#f02558" fillOpacity={0.15} />
                                            <Radar name="Horas" dataKey="Horas" stroke="#04c9a6" fill="#04c9a6" fillOpacity={0.15} />
                                            <Radar name="Capturas" dataKey="Capturas" stroke="#f1be26" fill="#f1be26" fillOpacity={0.15} />
                                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard icono={<Rocket size={20} />} titulo="Top 5 Drones Más Usados" subtitulo="Ranking global de equipos" color="#2c365e">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={topDronesGlobal} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={120} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.05)' }} />
                                            <Bar dataKey="misiones" name="Misiones" fill="#2c365e" radius={[0, 6, 6, 0]} barSize={25} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                            </>
                        ) : (
                            <>
                                <ChartCard icono={<DollarSign size={20} />} titulo="Ingresos Totales por Servicio" subtitulo="Facturación acumulada global" color="#04c9a6">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={ingresosGlobalesPorServicio} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(4, 201, 166, 0.05)' }} />
                                            <Bar dataKey="value" name="Ingresos (L)" fill="#04c9a6" radius={[6, 6, 0, 0]} barSize={35} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard
                                    icono={<TrendingUp size={20} />}
                                    titulo="Tendencia Global de Ingresos"
                                    subtitulo={subtituloPeriodo}
                                    color="#2dd2f6"
                                    acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                                >
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={tendenciaGlobal} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="gradGlobalIngresos" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.8} />
                                                    <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.05} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                            <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                            <Area type="monotone" dataKey="facturacion" name="Facturación (L)" stroke="#2dd2f6" fill="url(#gradGlobalIngresos)" strokeWidth={3} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard icono={<Target size={20} />} titulo="Rendimiento por Categoría" subtitulo="Comparativa normalizada (0-100)" color="#f02558">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RadarChart outerRadius={110} data={radarGlobal}>
                                            <PolarGrid stroke="#e2e8f0" />
                                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                                            <PolarRadiusAxis tick={{ fontSize: 9, fill: '#94a3b8' }} />
                                            <Radar name="Misiones" dataKey="Misiones" stroke="#f02558" fill="#f02558" fillOpacity={0.15} />
                                            <Radar name="Horas" dataKey="Horas" stroke="#04c9a6" fill="#04c9a6" fillOpacity={0.15} />
                                            <Radar name="Capturas" dataKey="Capturas" stroke="#f1be26" fill="#f1be26" fillOpacity={0.15} />
                                            <Legend wrapperStyle={{ fontSize: '12px' }} />
                                            <Tooltip content={<TooltipPersonalizado />} />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                                <ChartCard icono={<Layers size={20} />} titulo="Top 5 Servicios" subtitulo="Ranking global por ingresos" color="#2c365e">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={topServiciosGlobal} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                            <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={120} />
                                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.05)' }} />
                                            <Bar dataKey="monto" name="Monto (L)" fill="#2c365e" radius={[0, 6, 6, 0]} barSize={25} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </ChartCard>
                            </>
                        )}
                    </div>

                    <SectionHeading title="Detalle de la Categoría Seleccionada" />
                    <div style={{ display: 'flex', paddingTop: '10px', marginBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
                        {categorias.map((cat) => {
                            const Icono = iconoDe(cat.id);
                            const activa = categoriaActiva === cat.id;
                            return (
                                <button key={cat.id} onClick={() => setCategoriaActiva(cat.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '8px 16px', fontSize: '12px', fontWeight: '600', borderRadius: '20px', cursor: 'pointer', background: activa ? 'var(--color-primary)' : 'var(--white)', border: activa ? '2px solid var(--color-primary)' : '2px solid var(--light-gray)', color: activa ? 'var(--white)' : 'var(--text-light)' }}>
                                    <Icono size={14} /> {formatearCategoria(cat.id)}
                                </button>
                            );
                        })}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>

                        <ChartCard
                            icono={<BarChart3 size={20} />}
                            titulo={tituloTendencia}
                            subtitulo={`Evolución de ${formatearCategoria(categoriaActiva)}`}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={tendenciaFiltrada} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(45, 210, 246, 0.05)' }} />
                                    <Bar dataKey={mainMode === 'PERSONAL' ? 'misiones' : 'facturacion'} name={mainMode === 'PERSONAL' ? 'Misiones' : 'Facturación (L)'} fill="#2dd2f6" radius={[6, 6, 0, 0]} barSize={35} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard icono={<BarChart3 size={20} />} titulo="Distribución de Métricas" subtitulo={`Totales de ${formatearCategoria(categoriaActiva)}`} color="#f1be26">
                            {metricasFiltradas.length === 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-light)', gap: '8px' }}>
                                    <BarChart3 size={48} color="var(--light-gray)" />
                                    <span style={{ fontSize: '13px' }}>Sin datos para esta categoría</span>
                                </div>
                            ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={metricasFiltradas} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <YAxis dataKey="name" type="category" tick={{ fontSize: 13, fill: '#64748b', fontWeight: '600' }} axisLine={false} tickLine={false} width={90} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.05)' }} />
                                        <Bar dataKey="value" name="Total" radius={[0, 6, 6, 0]} barSize={32}>
                                            {metricasFiltradas.map((entry, idx) => (
                                                <Cell key={idx} fill={COLORES_METRICA[entry.name] || COLORES[idx % COLORES.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            )}
                        </ChartCard>

                        <ChartCard icono={<Target size={20} />} titulo="Comparativa de la Categoría" subtitulo="Rendimiento vs Total Global" color="#f02558">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart outerRadius={110} data={radarFiltrado}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fill: '#64748b' }} />
                                    <PolarRadiusAxis tick={{ fontSize: 10, fill: '#94a3b8' }} domain={[0, 100]} />
                                    <Radar name="Categoría" dataKey="cat" stroke="#f02558" fill="#f02558" fillOpacity={0.4} />
                                    <Radar name="Global (100%)" dataKey="global" stroke="#cbd5e1" fill="#cbd5e1" fillOpacity={0.1} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        {mainMode === 'PERSONAL' ? (
                            <ChartCard icono={<Rocket size={20} />} titulo="Top 5 Drones" subtitulo="Equipos más usados en esta categoría" color="#2c365e">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={topDronesFiltrado} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={120} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.05)' }} />
                                        <Bar dataKey="misiones" name="Misiones" fill="#2c365e" radius={[0, 6, 6, 0]} barSize={25} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </ChartCard>
                        ) : (
                            <ChartCard icono={<Users size={20} />} titulo="Top 5 Clientes" subtitulo="Mejores clientes en esta categoría" color="#2c365e">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={topClientesFiltrado} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                        <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                        <YAxis dataKey="nombre" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={120} />
                                        <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.05)' }} />
                                        <Bar dataKey="monto" name="Monto (L)" fill="#2c365e" radius={[0, 6, 6, 0]} barSize={25} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </ChartCard>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}