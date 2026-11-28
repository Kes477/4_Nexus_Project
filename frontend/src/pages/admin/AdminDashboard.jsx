import { useState, useEffect, useMemo } from 'react';
import { Users, Package, Star, Layers, Loader2, BarChart3, PieChart as PieIcon, TrendingUp, Activity, Award, Calendar } from 'lucide-react';
import { SectionHeading } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend, LineChart, Line } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#2c365e', '#a855f7', '#10b981', '#ef4444'];

const COLORES_ESTADO = {
    'Activa': '#10b981',
    'Inactiva': '#f59e0b',
    'Suspendida': '#ef4444',
    'Bloqueada': '#64748b',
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

const TooltipPersonalizado = ({ active, payload, label }) => {
    if (!active || !payload || payload.length === 0) return null;
    return (
        <div style={{
            background: 'var(--white)',
            border: '1px solid var(--light-gray)',
            borderRadius: '8px',
            padding: '10px 14px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.08)',
            fontSize: '12px',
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
        background: 'var(--white)',
        padding: '24px',
        borderRadius: '12px',
        border: '1px solid var(--light-gray)',
        boxShadow: '0 4px 15px rgba(0,0,0,0.03)',
        display: 'flex',
        flexDirection: 'column',
    }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: `${color}1a`, color, padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {icono}
                </div>
                <div>
                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '15px', fontWeight: '700' }}>
                        {titulo}
                    </h3>
                    {subtitulo && <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>{subtitulo}</span>}
                </div>
            </div>
            {acciones}
        </div>
        <div style={{ flex: 1, minHeight: '320px' }}>
            {children}
        </div>
    </div>
);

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

const AdminDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();
    const [cargando, setCargando] = useState(true);
    const [usuarios, setUsuarios] = useState([]);
    const [productos, setProductos] = useState([]);
    const [categorias, setCategorias] = useState([]);
    const [resenias, setResenias] = useState([]);
    const [clientesActivos, setClientesActivos] = useState(0);
    
    const [periodoUsuarios, setPeriodoUsuarios] = useState('mes');
    const [periodoResenias, setPeriodoResenias] = useState('mes');

    useEffect(() => {
        let isMounted = true;

        const cargar = async () => {
            setCargando(true);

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
            ]);

            if (!isMounted) return;

            setUsuarios(resultados[0].status === 'fulfilled' ? resultados[0].value : []);
            setProductos(resultados[1].status === 'fulfilled' ? resultados[1].value : []);
            setCategorias(resultados[2].status === 'fulfilled' ? resultados[2].value : []);
            setResenias(resultados[3].status === 'fulfilled' ? resultados[3].value : []);
            setClientesActivos(
                resultados[4].status === 'fulfilled' && resultados[4].value
                    ? (resultados[4].value.total || 0)
                    : 0
            );

            setCargando(false);
        };

        cargar();
        return () => { isMounted = false; };
    }, []);

    const dataUsuariosEstado = useMemo(() => {
        const conteo = {};
        usuarios.forEach(u => {
            const nombre = u.estado_nombre || u.estado_cuenta || 'Desconocido';
            conteo[nombre] = (conteo[nombre] || 0) + 1;
        });
        return Object.keys(conteo).map(k => ({ name: k, value: conteo[k] }));
    }, [usuarios]);

    const dataUsuariosRol = useMemo(() => {
        const conteo = {};
        usuarios.forEach(u => {
            const roles = Array.isArray(u.roles) && u.roles.length > 0 ? u.roles : ['Sin rol'];
            roles.forEach(r => {
                conteo[r] = (conteo[r] || 0) + 1;
            });
        });
        return Object.keys(conteo)
            .map(k => ({ name: k, value: conteo[k] }))
            .sort((a, b) => b.value - a.value);
    }, [usuarios]);

    const dataRegistrosTiempo = useMemo(() => {
        const periodos = generarPeriodos(periodoUsuarios, CANTIDAD_POR_PERIODO[periodoUsuarios]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, cantidad: 0 }]));
        usuarios.forEach(u => {
            const k = keyFecha(u.date_joined, periodoUsuarios);
            if (k && mapa[k]) mapa[k].cantidad += 1;
        });
        return periodos.map(p => mapa[p.key]);
    }, [usuarios, periodoUsuarios]);

    const dataProductosTipo = useMemo(() => {
        const labels = { ARTICULO: 'Artículos', SERVICIO: 'Servicios', SUSCRIPCION: 'Suscripciones' };
        const conteo = { ARTICULO: 0, SERVICIO: 0, SUSCRIPCION: 0 };
        productos.forEach(p => {
            if (conteo[p.tipo_producto] !== undefined) conteo[p.tipo_producto] += 1;
        });
        return Object.keys(conteo).map(k => ({ name: labels[k], value: conteo[k] }));
    }, [productos]);

    const dataProductosCategoria = useMemo(() => {
        const conteo = {};
        productos.forEach(p => {
            const cat = p.categoria || 'Sin categoría';
            conteo[cat] = (conteo[cat] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(k => ({ name: k, value: conteo[k] }))
            .sort((a, b) => b.value - a.value);
    }, [productos]);

    const dataCalificaciones = useMemo(() => {
        const conteo = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        resenias.forEach(r => {
            const c = Math.round(Number(r.calificacion));
            if (conteo[c] !== undefined) conteo[c] += 1;
        });
        return [1, 2, 3, 4, 5].map(k => ({ name: `${k}★`, value: conteo[k] }));
    }, [resenias]);

    const dataReseniasTiempo = useMemo(() => {
        const periodos = generarPeriodos(periodoResenias, CANTIDAD_POR_PERIODO[periodoResenias]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, cantidad: 0 }]));
        resenias.forEach(r => {
            const k = keyFecha(r.fecha_resenia, periodoResenias);
            if (k && mapa[k]) mapa[k].cantidad += 1;
        });
        return periodos.map(p => mapa[p.key]);
    }, [resenias, periodoResenias]);

    const calificacionPromedio = useMemo(() => {
        if (resenias.length === 0) return '0.0';
        const suma = resenias.reduce((s, r) => s + Number(r.calificacion || 0), 0);
        return (suma / resenias.length).toFixed(1);
    }, [resenias]);

    const productosDestacados = useMemo(
        () => productos.filter(p => p.es_destacado).length,
        [productos]
    );

    let nombreAdmin = 'Administrador';
    if (usuario) {
        if (usuario.first_name) {
            nombreAdmin = `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        } else if (usuario.email) {
            nombreAdmin = usuario.email.split('@')[0];
        }
    }

    const tarjetas = [
        { label: 'Total Usuarios', value: usuarios.length, sub: 'Registrados en el sistema', icon: <Users size={20} />, color: '#3b82f6' },
        { label: 'Clientes Activos', value: clientesActivos, sub: 'Con estado activo', icon: <Award size={20} />, color: '#10b981' },
        { label: 'Total Productos', value: productos.length, sub: `${productosDestacados} destacados`, icon: <Package size={20} />, color: '#a855f7' },
        { label: 'Categorías', value: categorias.length, sub: 'En el catálogo', icon: <Layers size={20} />, color: '#f59e0b' },
        { label: 'Reseñas', value: resenias.length, sub: `Promedio ${calificacionPromedio}★`, icon: <Star size={20} color="#f1be26" />, color: '#f1be26' },
    ];

    if (cargandoSesion || cargando) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--bg-color)' }}>
                <Loader2 className="animate-spin" size={48} color="var(--color-primary)" />
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', padding: '20px', width: '100%', boxSizing: 'border-box' }}>

            <div>
                <h1 style={{ margin: 0, fontSize: '28px', color: 'var(--color-dark)', fontWeight: '800' }}>
                    Panel de Administración
                </h1>
                <p style={{ margin: '8px 0 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                    Resumen global de {nombreAdmin} — usuarios, catálogo y actividad.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px' }}>
                {tarjetas.map((m, i) => (
                    <div key={i} style={{ background: 'var(--white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--light-gray)', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{m.label}</span>
                            <div style={{ color: m.color, background: `${m.color}1a`, padding: '8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{m.icon}</div>
                        </div>
                        <h2 style={{ margin: '0 0 8px 0', fontSize: '28px', color: 'var(--color-dark)', fontWeight: '900' }}>{m.value}</h2>
                        <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>{m.sub}</span>
                    </div>
                ))}
            </div>

            <SectionHeading title="Análisis de Usuarios" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
                
                <ChartCard icono={<PieIcon size={20} />} titulo="Usuarios por Estado" subtitulo="Distribución actual de cuentas" color="#3b82f6">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={dataUsuariosEstado} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={60} paddingAngle={4}>
                                {dataUsuariosEstado.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORES_ESTADO[entry.name] || COLORES[index % COLORES.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<TooltipPersonalizado />} />
                            <Legend wrapperStyle={{ fontSize: '13px' }} iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard icono={<Users size={20} />} titulo="Distribución por Rol" subtitulo="Roles asignados a los usuarios" color="#a855f7">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={dataUsuariosRol} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={60} paddingAngle={4}>
                                {dataUsuariosRol.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORES[index % COLORES.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<TooltipPersonalizado />} />
                            <Legend wrapperStyle={{ fontSize: '13px' }} iconType="circle" />
                        </PieChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            <ChartCard 
                icono={<Activity size={20} />} 
                titulo="Registros de Usuarios" 
                subtitulo={SUBTITULO_PERIODO[periodoUsuarios]} 
                color="#04c9a6"
                acciones={<PeriodoSelector periodo={periodoUsuarios} onChange={setPeriodoUsuarios} />}
            >
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dataRegistrosTiempo} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: periodoUsuarios === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodoUsuarios === 'dia' ? 1 : 0} />
                        <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                        <Tooltip content={<TooltipPersonalizado />} />
                        <Line type="monotone" dataKey="cantidad" name="Usuarios" stroke="#04c9a6" strokeWidth={3} dot={{ r: 4, fill: '#04c9a6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 6 }} />
                    </LineChart>
                </ResponsiveContainer>
            </ChartCard>

            <SectionHeading title="Análisis del Catálogo" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
                
                <ChartCard icono={<BarChart3 size={20} />} titulo="Productos por Tipo" subtitulo="Distribución del catálogo" color="#2dd2f6">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dataProductosTipo} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(45, 210, 246, 0.05)' }} />
                            <Bar dataKey="value" name="Cantidad" radius={[6, 6, 0, 0]} barSize={45}>
                                {dataProductosTipo.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORES[index % COLORES.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard icono={<Layers size={20} />} titulo="Productos por Categoría" subtitulo="Oferta por cada categoría" color="#f59e0b">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dataProductosCategoria} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                            <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={100} />
                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(245, 158, 11, 0.05)' }} />
                            <Bar dataKey="value" name="Productos" fill="#f59e0b" radius={[0, 6, 6, 0]} barSize={25} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            <SectionHeading title="Análisis de Reseñas" />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px' }}>
                
                <ChartCard 
                    icono={<Calendar size={20} />} 
                    titulo="Reseñas en el Tiempo" 
                    subtitulo={SUBTITULO_PERIODO[periodoResenias]} 
                    color="#f02558"
                    acciones={<PeriodoSelector periodo={periodoResenias} onChange={setPeriodoResenias} />}
                >
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dataReseniasTiempo} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis dataKey="label" tick={{ fontSize: periodoResenias === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodoResenias === 'dia' ? 1 : 0} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(240, 37, 88, 0.05)' }} />
                            <Bar dataKey="cantidad" name="Reseñas" fill="#f02558" radius={[6, 6, 0, 0]} barSize={30} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard icono={<Star size={20} color="#f1be26" />} titulo="Distribución de Calificaciones" subtitulo="Puntuación de los usuarios" color="#f1be26">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dataCalificaciones} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 14, fill: '#64748b' }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                            <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(241, 190, 38, 0.05)' }} />
                            <Bar dataKey="value" name="Reseñas" fill="#f1be26" radius={[6, 6, 0, 0]} barSize={45} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>

            </div>

        </div>
    );
};

export default AdminDashboard;