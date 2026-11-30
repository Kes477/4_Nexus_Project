import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Users, Package, Star, Layers, Loader2, RefreshCw, Inbox,
    Plane, ShieldCheck, Activity, PieChart as PieIcon, BarChart3
} from 'lucide-react';
import { useSesion } from '../../hooks/useSesion';
import {
    ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
    PieChart, Pie, Cell, Legend, LabelList, AreaChart, Area
} from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#3b82f6', '#a855f7', '#10b981', '#64748b'];

const COLORES_ESTADO = {
    'Activa': '#10b981',
    'Activo': '#10b981',
    'Inactiva': '#f59e0b',
    'Inactivo': '#f59e0b',
    'Suspendida': '#ef4444',
    'Suspendido': '#ef4444',
    'Bloqueada': '#64748b',
    'Bloqueado': '#64748b',
};

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const PERIODOS = [
    { val: 'dia', label: 'Día' },
    { val: 'mes', label: 'Mes' },
    { val: 'anio', label: 'Año' },
];

const CANTIDAD_POR_PERIODO = { dia: 14, mes: 6, anio: 5 };

const SUBTITULO_PERIODO = {
    dia: 'Últimos 14 días',
    mes: 'Últimos 6 meses',
    anio: 'Últimos 5 años',
};

const fetchTodo = async (url, headers) => {
    const resp = await fetch(url, { headers });
    if (!resp.ok) throw new Error(`Error ${resp.status} en ${url}`);
    const data = await resp.json();
    if (Array.isArray(data)) return data;
    if (!data || !data.results) return [];
    let todos = [...data.results];
    let siguiente = data.next;
    while (siguiente) {
        const r = await fetch(siguiente, { headers });
        if (!r.ok) break;
        const d = await r.json();
        todos = [...todos, ...(d.results || [])];
        siguiente = d.next;
    }
    return todos;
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
        <div style={{ position: 'relative', width: '114px', height: '114px', flexShrink: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                    <Pie
                        data={datos}
                        dataKey="value"
                        cx="50%"
                        cy="50%"
                        startAngle={90}
                        endAngle={-270}
                        innerRadius={39}
                        outerRadius={49}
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

const PanelModulo = ({ titulo, subtitulo, icono, color = '#04c9a6', badge, acciones, children, style = {} }) => (
    <div style={{
        background: 'var(--white)',
        borderRadius: '14px',
        border: '1px solid var(--light-gray)',
        boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
        padding: '22px 24px',
        display: 'flex',
        flexDirection: 'column',
        ...style,
    }}>
        <div style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '16px',
            paddingBottom: '12px',
            borderBottom: '1px solid var(--light-gray)',
            flexWrap: 'wrap',
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                {icono && (
                    <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: `${color}14`,
                        color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                    }}>
                        {icono}
                    </div>
                )}
                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '15px', fontWeight: '700', color: 'var(--color-dark)' }}>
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
                        <p style={{
                            margin: '3px 0 0 0',
                            fontSize: '11px',
                            fontWeight: '600',
                            textTransform: 'uppercase',
                            letterSpacing: '0.45px',
                            color: 'var(--text-light)',
                        }}>
                            {subtitulo}
                        </p>
                    )}
                </div>
            </div>
            {acciones}
        </div>
        <div style={{ flex: 1, minHeight: '220px', width: '100%' }}>
            {children}
        </div>
    </div>
);

const AdminDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();
    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(false);
    const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

    const [usuarios, setUsuarios] = useState([]);
    const [solicitudesPiloto, setSolicitudesPiloto] = useState([]);
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [resenias, setResenias] = useState([]);
    const [clientesActivos, setClientesActivos] = useState(0);

    const [periodoResenias, setPeriodoResenias] = useState('mes');

    const cargar = useCallback(async (esManual = false) => {
        if (esManual) setActualizando(true);
        else setCargando(true);

        const headers = {
            'Authorization': `Bearer ${getToken()}`,
            'Content-Type': 'application/json',
        };

        const resultados = await Promise.allSettled([
            fetchTodo(`${API_URL}/gestion/usuarios/`, headers),
            fetchTodo(`${API_URL}/catalogo/productos/`, headers),
            fetchTodo(`${API_URL}/catalogo/categorias/`, headers),
            fetchTodo(`${API_URL}/catalogo/resenias/`, headers),
            fetch(`${API_URL}/auth/clientes/activos/`, { headers }).then(r => r.ok ? r.json() : { total: 0 }),
            fetchTodo(`${API_URL}/gestion/solicitudes-piloto/`, headers),
        ]);

        setUsuarios(resultados[0].status === 'fulfilled' ? resultados[0].value : []);
        setProductos(resultados[1].status === 'fulfilled' ? resultados[1].value : []);
        setCategorias(resultados[2].status === 'fulfilled' ? resultados[2].value : []);
        setResenias(resultados[3].status === 'fulfilled' ? resultados[3].value : []);
        setClientesActivos(
            resultados[4].status === 'fulfilled' && resultados[4].value
                ? (resultados[4].value.total || 0)
                : 0
        );
        setSolicitudesPiloto(resultados[5].status === 'fulfilled' ? resultados[5].value : []);

        setUltimaActualizacion(new Date());
        setCargando(false);
        setActualizando(false);
    }, []);

    useEffect(() => {
        cargar(false);
    }, [cargar]);

    const filasRoles = useMemo(() => {
        const conteo = {};
        usuarios.forEach(u => {
            const roles = Array.isArray(u.roles) && u.roles.length > 0 ? u.roles : ['Sin rol'];
            roles.forEach(r => {
                const nombre = typeof r === 'object' ? (r.nombre || r.name || 'Sin rol') : r;
                conteo[nombre] = (conteo[nombre] || 0) + 1;
            });
        });
        const items = Object.entries(conteo)
            .map(([name, value], idx) => ({ name, value, color: COLORES[idx % COLORES.length] }))
            .sort((a, b) => b.value - a.value);
        const maxVal = Math.max(1, ...items.map(i => i.value));
        return items.map(i => ({ ...i, pct: Math.round((i.value / maxVal) * 100) }));
    }, [usuarios]);

    const rankingCategorias = useMemo(() => {
        const conteo = {};
        productos.forEach(p => {
            const cat = p.categoria_nombre || (typeof p.categoria === 'object' ? p.categoria?.nombre : p.categoria) || 'Sin categoría';
            conteo[cat] = (conteo[cat] || 0) + 1;
        });
        return Object.entries(conteo)
            .map(([name, total], idx) => ({ name, total, color: COLORES[idx % COLORES.length] }))
            .sort((a, b) => b.total - a.total)
            .slice(0, 6);
    }, [productos]);

    const dataUsuariosEstado = useMemo(() => {
        const conteo = {};
        usuarios.forEach(u => {
            const nombre = u.estado_nombre || u.estado_cuenta || 'Desconocido';
            conteo[nombre] = (conteo[nombre] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(k => ({ name: k, value: conteo[k] }))
            .sort((a, b) => b.value - a.value);
    }, [usuarios]);

    const dataProductosTipo = useMemo(() => {
        const mapa = {
            ARTICULO: { name: 'Artículos', activos: 0, inactivos: 0 },
            SERVICIO: { name: 'Servicios', activos: 0, inactivos: 0 },
            SUSCRIPCION: { name: 'Suscripciones', activos: 0, inactivos: 0 },
        };
        productos.forEach(p => {
            const item = mapa[p.tipo_producto];
            if (!item) return;
            if (p.activo) item.activos += 1;
            else item.inactivos += 1;
        });
        return Object.values(mapa);
    }, [productos]);

    const dataReseniasTiempo = useMemo(() => {
        const periodos = generarPeriodos(periodoResenias, CANTIDAD_POR_PERIODO[periodoResenias]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, cantidad: 0 }]));
        resenias.forEach(r => {
            const k = keyFecha(r.fecha_resenia, periodoResenias);
            if (k && mapa[k]) mapa[k].cantidad += 1;
        });
        return periodos.map(p => mapa[p.key]);
    }, [resenias, periodoResenias]);

    const dataCalificaciones = useMemo(() => {
        const conteo = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        resenias.forEach(r => {
            const c = Math.round(Number(r.calificacion));
            if (conteo[c] !== undefined) conteo[c] += 1;
        });
        return [5, 4, 3, 2, 1].map(k => ({ name: `${k}★`, value: conteo[k] }));
    }, [resenias]);

    const calificacionPromedio = useMemo(() => {
        if (resenias.length === 0) return '0.0';
        const suma = resenias.reduce((s, r) => s + Number(r.calificacion || 0), 0);
        return (suma / resenias.length).toFixed(1);
    }, [resenias]);

    const porcentajeSatisfaccion = useMemo(() => {
        if (resenias.length === 0) return 0;
        const positivas = resenias.filter(r => Number(r.calificacion) >= 4).length;
        return Math.round((positivas / resenias.length) * 100);
    }, [resenias]);

    const productosActivos = useMemo(
        () => productos.filter(p => p.activo).length,
        [productos]
    );

    const productosDestacados = useMemo(
        () => productos.filter(p => p.es_destacado).length,
        [productos]
    );

    const pctActivosCatalogo = productos.length > 0
        ? Math.round((productosActivos / productos.length) * 100)
        : 0;

    const pctClientesActivos = usuarios.length > 0
        ? Math.round((clientesActivos / usuarios.length) * 100)
        : 0;

    let nombreAdmin = 'Administrador';
    if (usuario) {
        if (usuario.nombre_completo) nombreAdmin = usuario.nombre_completo;
        else if (usuario.first_name) nombreAdmin = `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        else if (usuario.email) nombreAdmin = usuario.email.split('@')[0];
    }

    const kpisPrincipales = [
        { label: 'Total Usuarios', sub: 'Cuentas registradas', value: usuarios.length, color: '#3b82f6', icon: <Users size={18} /> },
        { label: 'Clientes Activos', sub: `${pctClientesActivos}% del total`, value: clientesActivos, color: '#10b981', icon: <ShieldCheck size={18} /> },
        { label: 'Productos Catálogo', sub: `${productosDestacados} destacados`, value: productos.length, color: '#04c9a6', icon: <Package size={18} /> },
        { label: 'Categorías', sub: 'Segmentos activos', value: categorias.length, color: '#f59e0b', icon: <Layers size={18} /> },
        { label: 'Solicitudes Piloto', sub: 'Por revisar', value: solicitudesPiloto.length, color: '#a855f7', icon: <Plane size={18} /> },
        { label: 'Reseñas', sub: `Promedio ${calificacionPromedio} ★`, value: resenias.length, color: '#f1be26', icon: <Star size={18} /> },
    ];

    if (cargandoSesion || cargando) {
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
                <Loader2 className="animate-spin" size={42} color="var(--color-primary)" />
                <span style={{ fontSize: '13px', color: 'var(--text-light)', fontWeight: '500' }}>
                    Cargando métricas del sistema...
                </span>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
            padding: '28px 36px',
            width: '100%',
            maxWidth: '1640px',
            margin: '0 auto',
            boxSizing: 'border-box',
            backgroundColor: 'var(--bg-color)',
        }}>
            {/* Encabezado */}
            <div style={{
                background: 'var(--white)',
                padding: '20px 26px',
                borderRadius: '14px',
                border: '1px solid var(--light-gray)',
                boxShadow: '0 4px 18px rgba(15, 23, 42, 0.04)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '14px',
                flexWrap: 'wrap',
            }}>
                <div>
                    <h1 style={{ margin: 0, fontSize: '25px', fontWeight: '800', color: 'var(--color-dark)', letterSpacing: '-0.02em' }}>
                        Panel de Administración
                    </h1>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: 'var(--text-light)' }}>
                        Resumen operativo de <strong style={{ color: 'var(--color-dark)' }}>{nombreAdmin}</strong> — cuentas, catálogo y reseñas.
                    </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    {ultimaActualizacion && (
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                            Actualizado {ultimaActualizacion.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    )}
                    <button
                        type="button"
                        onClick={() => cargar(true)}
                        disabled={actualizando}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '7px',
                            padding: '9px 16px',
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

            {/* Fila Superior KPIs */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
                gap: '16px',
            }}>
                {kpisPrincipales.map((kpi, idx) => (
                    <div
                        key={idx}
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
                                {kpi.label}
                            </span>
                            <span style={{
                                width: '34px',
                                height: '34px',
                                borderRadius: '9px',
                                background: `${kpi.color}14`,
                                color: kpi.color,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}>
                                {kpi.icon}
                            </span>
                        </div>
                        <div style={{
                            fontSize: '29px',
                            fontWeight: '800',
                            color: 'var(--color-dark)',
                            fontVariantNumeric: 'tabular-nums',
                            lineHeight: 1.1,
                        }}>
                            {kpi.value.toLocaleString()}
                        </div>
                        <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{kpi.sub}</span>
                    </div>
                ))}
            </div>

            {/* Bloque Principal Bento: Barras Progreso Roles + Productos por Tipo + Top Categorías */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '20px',
            }}>
                <PanelModulo
                    titulo="Usuarios por Rol"
                    subtitulo="Distribución de roles"
                    icono={<Users size={17} />}
                    color="#3b82f6"
                    badge={`${filasRoles.length} roles`}
                >
                    {filasRoles.length === 0 ? (
                        <EstadoVacio mensaje="Sin roles registrados" />
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', paddingTop: '4px' }}>
                            {filasRoles.map((item, i) => (
                                <div key={i}>
                                    <div style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        fontSize: '13px',
                                        fontWeight: '600',
                                        color: 'var(--color-dark)',
                                        marginBottom: '6px',
                                    }}>
                                        <span>{item.name}</span>
                                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{item.value}</span>
                                    </div>
                                    <div style={{
                                        width: '100%',
                                        height: '8px',
                                        borderRadius: '999px',
                                        background: 'var(--bg-color)',
                                        overflow: 'hidden',
                                    }}>
                                        <div style={{
                                            width: `${item.pct}%`,
                                            height: '100%',
                                            borderRadius: '999px',
                                            background: item.color,
                                            transition: 'width 0.35s ease',
                                        }} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </PanelModulo>

                <PanelModulo
                    titulo="Productos por Tipo y Estado"
                    subtitulo="Activos vs inactivos"
                    icono={<BarChart3 size={17} />}
                    color="#04c9a6"
                    badge={`${productosActivos} activos`}
                >
                    {productos.length === 0 ? (
                        <EstadoVacio mensaje="Sin productos en catálogo" />
                    ) : (
                        <ResponsiveContainer width="100%" height={235}>
                            <BarChart data={dataProductosTipo} margin={{ top: 14, right: 12, left: -16, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<TooltipPersonalizado />} />
                                <Legend wrapperStyle={{ fontSize: '11px' }} iconType="circle" />
                                <Bar dataKey="activos" name="Activos" stackId="prod" fill="#04c9a6" barSize={36} />
                                <Bar dataKey="inactivos" name="Inactivos" stackId="prod" fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={36}>
                                    <LabelList dataKey="inactivos" position="top" style={{ fill: '#475569', fontSize: 11, fontWeight: 700 }} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </PanelModulo>

                <PanelModulo
                    titulo="Categorías con Mayor Oferta"
                    subtitulo="Top del catálogo"
                    icono={<Layers size={17} />}
                    color="#f59e0b"
                    badge={`${categorias.length} total`}
                >
                    {rankingCategorias.length === 0 ? (
                        <EstadoVacio mensaje="Sin categorías con productos" />
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {rankingCategorias.map((cat, idx) => (
                                <div
                                    key={idx}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        padding: '9px 13px',
                                        borderRadius: '10px',
                                        background: 'var(--bg-color)',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                                        <span style={{
                                            width: '22px',
                                            height: '22px',
                                            borderRadius: '50%',
                                            background: `${cat.color}20`,
                                            color: cat.color,
                                            fontSize: '11px',
                                            fontWeight: '800',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0,
                                        }}>
                                            {idx + 1}
                                        </span>
                                        <span style={{
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            color: 'var(--color-dark)',
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}>
                                            {cat.name}
                                        </span>
                                    </div>
                                    <span style={{
                                        fontSize: '13px',
                                        fontWeight: '800',
                                        color: 'var(--color-dark)',
                                        fontVariantNumeric: 'tabular-nums',
                                    }}>
                                        {cat.total}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </PanelModulo>
            </div>

            {/* Bloque Intermedio: Anillos de Progreso + Dona de Estado de Cuentas */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: '20px',
            }}>
                <PanelModulo
                    titulo="Indicadores de Cobertura y Calidad"
                    subtitulo="Proporción operativa"
                    icono={<ShieldCheck size={17} />}
                    color="#10b981"
                >
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                        gap: '16px',
                        alignItems: 'center',
                        justifyItems: 'center',
                        height: '100%',
                        padding: '8px 0',
                    }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                            <AnilloProgreso porcentaje={pctActivosCatalogo} color="#04c9a6" subLabel="Activos" />
                            <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-light)', textAlign: 'center' }}>
                                Catálogo disponible
                            </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                            <AnilloProgreso porcentaje={pctClientesActivos} color="#3b82f6" subLabel="Activos" />
                            <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-light)', textAlign: 'center' }}>
                                Clientes activos
                            </span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                            <AnilloProgreso porcentaje={porcentajeSatisfaccion} color="#f1be26" subLabel="4★ y 5★" />
                            <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-light)', textAlign: 'center' }}>
                                Valoración alta
                            </span>
                        </div>
                    </div>
                </PanelModulo>

                <PanelModulo
                    titulo="Cuentas por Estado"
                    subtitulo="Estado actual de usuarios"
                    icono={<PieIcon size={17} />}
                    color="#a855f7"
                    badge={`${usuarios.length} cuentas`}
                >
                    {dataUsuariosEstado.length === 0 ? (
                        <EstadoVacio mensaje="Sin datos de estado de cuentas" />
                    ) : (
                        <ResponsiveContainer width="100%" height={235}>
                            <PieChart>
                                <Pie
                                    data={dataUsuariosEstado}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="48%"
                                    innerRadius={52}
                                    outerRadius={80}
                                    paddingAngle={4}
                                >
                                    {dataUsuariosEstado.map((entry, index) => (
                                        <Cell key={`est-${index}`} fill={COLORES_ESTADO[entry.name] || COLORES[index % COLORES.length]} />
                                    ))}
                                </Pie>
                                <Tooltip content={<TooltipPersonalizado />} />
                                <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                            </PieChart>
                        </ResponsiveContainer>
                    )}
                </PanelModulo>
            </div>

            {/* Bloque Inferior: Tendencia de Reseñas (Área) + Distribución de Calificaciones (Barras) */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
                gap: '20px',
            }}>
                <PanelModulo
                    titulo="Reseñas en el Tiempo"
                    subtitulo={SUBTITULO_PERIODO[periodoResenias]}
                    icono={<Activity size={17} />}
                    color="#f02558"
                    badge={`${resenias.length} reseñas`}
                    acciones={<PeriodoSelector periodo={periodoResenias} onChange={setPeriodoResenias} />}
                >
                    <ResponsiveContainer width="100%" height={240}>
                        <AreaChart data={dataReseniasTiempo} margin={{ top: 12, right: 14, left: -16, bottom: 0 }}>
                            <defs>
                                <linearGradient id="areaReseniasGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#f02558" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#f02558" stopOpacity={0.0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis
                                dataKey="label"
                                tick={{ fontSize: periodoResenias === 'dia' ? 10 : 12, fill: '#64748b' }}
                                axisLine={false}
                                tickLine={false}
                                interval={periodoResenias === 'dia' ? 1 : 0}
                            />
                            <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<TooltipPersonalizado />} />
                            <Area
                                type="monotone"
                                dataKey="cantidad"
                                name="Reseñas"
                                stroke="#f02558"
                                strokeWidth={2.5}
                                fill="url(#areaReseniasGrad)"
                                dot={{ r: 3.5, fill: '#f02558', strokeWidth: 2, stroke: '#fff' }}
                                activeDot={{ r: 5.5 }}
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </PanelModulo>

                <PanelModulo
                    titulo="Distribución de Calificaciones"
                    subtitulo="Puntuación otorgada"
                    icono={<Star size={17} />}
                    color="#f1be26"
                    badge={`Media ${calificacionPromedio} ★`}
                >
                    {resenias.length === 0 ? (
                        <EstadoVacio mensaje="Aún no hay reseñas registradas" />
                    ) : (
                        <ResponsiveContainer width="100%" height={240}>
                            <BarChart data={dataCalificaciones} margin={{ top: 18, right: 14, left: -16, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.06)' }} />
                                <Bar dataKey="value" name="Reseñas" fill="#f1be26" radius={[7, 7, 0, 0]} barSize={38}>
                                    <LabelList dataKey="value" position="top" style={{ fill: '#475569', fontSize: 11, fontWeight: 700 }} />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    )}
                </PanelModulo>
            </div>
        </div>
    );
};

export default AdminDashboard;