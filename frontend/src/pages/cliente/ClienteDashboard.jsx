import { useState, useEffect, useMemo } from 'react';
import { BarChart3, Loader2, Box, CheckCircle2, Clock, DollarSign, PieChart as PieIcon, TrendingUp, Star, Layers, Target } from 'lucide-react';
import { Tabs, Button, SectionHeading } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#2c365e', '#a855f7'];

const COLORES_ESTADO = {
    'Completado': '#10b981',
    'En marcha': '#04c9a6',
    'Aceptada': '#2dd2f6',
    'En revisión': '#f59e0b',
    'Cancelada': '#ef4444',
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
    const d = new Date(`${fechaStr}T00:00:00`);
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
                <div style={{ background: `${color}1a`, color: color, padding: '10px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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

export const ClienteDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();

    const [activeTabIndex, setActiveTabIndex] = useState(0);
    const [periodo, setPeriodo] = useState('mes');
    const [servicios, setServicios] = useState([]);
    const [cargandoServicios, setCargandoServicios] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const cargarServicios = async () => {
            setCargandoServicios(true);
            const token = getToken();
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            };

            try {
                const [catalogoResp, misionesResp] = await Promise.all([
                    fetch(`${API_URL}/catalogo/productos/?tipo_producto=SERVICIO`, { headers }),
                    fetch(`${API_URL}/pilotos/misiones/`, { headers })
                ]);

                if (!isMounted) return;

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
                        else if (m.estado === 'CANCELADA') statusText = 'Cancelada';

                        const productoCat = catList.find(p => p.id === m.producto);
                        let precioNum = 0;
                        if (productoCat && productoCat.precio_desde) {
                            precioNum = Number(productoCat.precio_desde);
                        }

                        return {
                            id: m.id,
                            categoria: m.categoria || 'Otros',
                            status: statusText,
                            fecha: m.fecha_programada,
                            precio: precioNum,
                            pilotoNombre: m.piloto_nombre
                        };
                    });
                    setServicios(mappedServicios);
                }
            } catch (error) {
                console.error("Error cargando el dashboard", error);
            } finally {
                if (isMounted) setCargandoServicios(false);
            }
        };

        cargarServicios();
        return () => { isMounted = false; };
    }, []);

    const categoriasUnicas = useMemo(() => {
        const cats = servicios.map(s => s.categoria);
        return [...new Set(cats)];
    }, [servicios]);

    const serviciosFiltrados = useMemo(() => {
        if (categoriasUnicas.length === 0) return [];
        const catActiva = categoriasUnicas[activeTabIndex];
        return servicios.filter(s => s.categoria === catActiva);
    }, [servicios, categoriasUnicas, activeTabIndex]);

    const metricasGlobales = useMemo(() => {
        const total = servicios.length;
        const completados = servicios.filter(s => s.status === 'Completado').length;
        const enProceso = servicios.filter(s => ['En revisión', 'Aceptada', 'En marcha'].includes(s.status)).length;
        const totalInvertido = servicios.reduce((sum, s) => sum + s.precio, 0);
        return { total, completados, enProceso, totalInvertido };
    }, [servicios]);

    const dataPorTipo = useMemo(() => {
        const conteo = {};
        servicios.forEach(s => {
            conteo[s.categoria] = (conteo[s.categoria] || 0) + 1;
        });
        return Object.keys(conteo).map(key => ({ name: key, value: conteo[key] }));
    }, [servicios]);

    const dataCostoPromedio = useMemo(() => {
        const acumulado = {};
        const cantidad = {};
        servicios.forEach(s => {
            acumulado[s.categoria] = (acumulado[s.categoria] || 0) + s.precio;
            cantidad[s.categoria] = (cantidad[s.categoria] || 0) + 1;
        });
        return Object.keys(acumulado).map(key => ({
            name: key,
            promedio: Number((acumulado[key] / cantidad[key]).toFixed(2))
        }));
    }, [servicios]);

    const dataTendencia = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, cantidad: 0 }]));
        serviciosFiltrados.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) mapa[k].cantidad += 1;
        });
        return periodos.map(p => mapa[p.key]);
    }, [serviciosFiltrados, periodo]);

    const dataEstados = useMemo(() => {
        const conteo = {};
        serviciosFiltrados.forEach(s => {
            conteo[s.status] = (conteo[s.status] || 0) + 1;
        });
        return Object.keys(conteo).map(key => ({ name: key, value: conteo[key] }));
    }, [serviciosFiltrados]);

    const dataInversion = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, monto: 0 }]));
        serviciosFiltrados.forEach(s => {
            const k = keyFecha(s.fecha, periodo);
            if (k && mapa[k]) mapa[k].monto += s.precio;
        });
        return periodos.map(p => mapa[p.key]);
    }, [serviciosFiltrados, periodo]);

    const dataPilotos = useMemo(() => {
        const conteo = {};
        serviciosFiltrados.forEach(s => {
            const nombre = s.pilotoNombre || 'Sin asignar';
            conteo[nombre] = (conteo[nombre] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: nombre, misiones: conteo[nombre] }))
            .sort((a, b) => b.misiones - a.misiones)
            .slice(0, 5);
    }, [serviciosFiltrados]);

    let nombreCompleto = 'Usuario';
    if (usuario) {
        if (usuario.first_name) {
            nombreCompleto = `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        } else if (usuario.email) {
            nombreCompleto = usuario.email.split('@')[0];
        }
    }

    const tarjetas = [
        { label: 'Total Servicios', value: metricasGlobales.total, sub: 'En todas las categorías', icon: <Box size={20} />, color: '#3b82f6' },
        { label: 'Completados', value: metricasGlobales.completados, sub: 'Histórico total', icon: <CheckCircle2 size={20} />, color: '#10b981' },
        { label: 'En Proceso', value: metricasGlobales.enProceso, sub: 'Actualmente activos', icon: <Clock size={20} />, color: '#f59e0b' },
        { label: 'Inversión Total', value: `L ${metricasGlobales.totalInvertido.toLocaleString()}`, sub: 'Presupuesto global', icon: <DollarSign size={20} />, color: 'var(--color-primary)' }
    ];

    const subtituloPeriodo = SUBTITULO_PERIODO[periodo];
    const tituloTendencia = periodo === 'dia' ? 'Historial Diario' : periodo === 'mes' ? 'Historial Mensual' : 'Historial Anual';
    const tituloInversion = periodo === 'dia' ? 'Inversión Diaria' : periodo === 'mes' ? 'Inversión Mensual' : 'Inversión Anual';

    if (cargandoSesion || cargandoServicios) {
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
                    Bienvenido, {nombreCompleto}
                </h1>
                <p style={{ margin: '8px 0 0 0', color: 'var(--text-light)', fontSize: '15px' }}>
                    Este es el resumen analítico global de tus servicios contratados.
                </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
                {tarjetas.map((m, i) => (
                    <div key={i} style={{ background: 'var(--white)', padding: '24px', borderRadius: '12px', border: '1px solid var(--light-gray)', boxShadow: '0 4px 15px rgba(0,0,0,0.02)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                            <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{m.label}</span>
                            <div style={{ color: m.color, background: `${m.color}1a`, padding: '8px', borderRadius: '8px' }}>{m.icon}</div>
                        </div>
                        <h2 style={{ margin: '0 0 8px 0', fontSize: '28px', color: 'var(--color-dark)', fontWeight: '900' }}>{m.value}</h2>
                        <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>{m.sub}</span>
                    </div>
                ))}
            </div>

            {servicios.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--white)', borderRadius: '12px', border: '1px dashed var(--light-gray)' }}>
                    <Box size={64} color="var(--light-gray)" style={{ margin: '0 auto 20px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '20px', marginBottom: '8px' }}>No tienes servicios activos</h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '400px', margin: '0 auto' }}>Cuando solicites un servicio, podrás ver su progreso y estadísticas aquí.</p>
                </div>
            ) : (
                <>
                    <SectionHeading title="Análisis Global por Tipo de Servicio" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '24px', marginBottom: '20px' }}>

                        <ChartCard icono={<Layers size={20} />} titulo="Volumen por Categoría" subtitulo="Total de servicios solicitados" color="#a855f7">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataPorTipo} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(168, 85, 247, 0.05)' }} />
                                    <Bar dataKey="value" name="Cantidad" fill="#a855f7" radius={[6, 6, 0, 0]} barSize={35}>
                                        {dataPorTipo.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORES[index % COLORES.length]} />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard icono={<Target size={20} />} titulo="Costo Promedio" subtitulo="Inversión media por categoría" color="#f02558">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataCostoPromedio} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(240, 37, 88, 0.05)' }} />
                                    <Bar dataKey="promedio" name="Costo Promedio (L)" fill="#f02558" radius={[6, 6, 0, 0]} barSize={35} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                    </div>

                    <SectionHeading title="Detalle por Categoría" />
                    <div style={{ display: 'flex', paddingTop: '10px', marginBottom: '15px' }}>
                        {categoriasUnicas.length > 1 ? (
                            <Tabs
                                tabs={categoriasUnicas}
                                activeTab={activeTabIndex}
                                onChange={(index) => setActiveTabIndex(index)}
                            />
                        ) : (
                            <span style={{ fontWeight: 'bold', color: 'var(--color-dark)', fontSize: '16px', padding: '10px 0' }}>
                                Categoría: {categoriasUnicas[0]}
                            </span>
                        )}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '24px' }}>

                        <ChartCard
                            icono={<BarChart3 size={20} />}
                            titulo={tituloTendencia}
                            subtitulo={subtituloPeriodo}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataTendencia} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(45, 210, 246, 0.05)' }} />
                                    <Bar dataKey="cantidad" name="Servicios" fill="#2dd2f6" radius={[6, 6, 0, 0]} barSize={35} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard icono={<PieIcon size={20} />} titulo="Estado de los Servicios" subtitulo="Distribución actual" color="#f1be26">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={dataEstados} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={60} paddingAngle={4}>
                                        {dataEstados.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORES_ESTADO[entry.name] || COLORES[index % COLORES.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Legend wrapperStyle={{ fontSize: '13px' }} iconType="circle" />
                                </PieChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard
                            icono={<TrendingUp size={20} />}
                            titulo={tituloInversion}
                            subtitulo={subtituloPeriodo}
                            color="#04c9a6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dataInversion} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorMonto" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#04c9a6" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#04c9a6" stopOpacity={0.05} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Area type="monotone" dataKey="monto" name="Inversión (L)" stroke="#04c9a6" fill="url(#colorMonto)" strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard icono={<Star size={20} />} titulo="Pilotos Frecuentes" subtitulo="Top 5 asignados en esta categoría" color="#2c365e">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataPilotos} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                    <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={100} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(44, 54, 94, 0.05)' }} />
                                    <Bar dataKey="misiones" name="Misiones" fill="#2c365e" radius={[0, 6, 6, 0]} barSize={25} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                    </div>
                </>
            )}
        </div>
    );
}