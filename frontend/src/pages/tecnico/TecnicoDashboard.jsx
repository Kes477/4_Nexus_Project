import { useState, useEffect, useMemo } from 'react';
import { Wrench, Loader2, Box, CheckCircle2, Clock, AlertTriangle, PieChart as PieIcon, TrendingUp, Layers, MapPin, Activity } from 'lucide-react';
import { SectionHeading } from '../../components/ui';
import { useSesion } from '../../hooks/useSesion';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, AreaChart, Area, Legend } from 'recharts';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const getToken = () => localStorage.getItem('access_token');

const COLORES = ['#04c9a6', '#2dd2f6', '#f1be26', '#f02558', '#2c365e', '#a855f7'];

const COLORES_ESTADO = {
    'Recibida': '#3b82f6',
    'En diagnóstico': '#f59e0b',
    'En reparación': '#2dd2f6',
    'Finalizada': '#10b981',
    'Entregada': '#04c9a6',
    'Cancelada': '#ef4444',
};

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const PERIODOS = [
    { val: 'dia', label: 'Día' },
    { val: 'mes', label: 'Mes' },
    { val: 'anio', label: 'Año' },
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
                    padding: '4px 10px', border: 'none', borderRadius: '4px',
                    fontSize: '11px', fontWeight: 'bold', cursor: 'pointer',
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

export const TecnicoDashboard = () => {
    const { usuario, cargando: cargandoSesion } = useSesion();

    const [periodo, setPeriodo] = useState('mes');
    const [ordenes, setOrdenes] = useState([]);
    const [cargandoOrdenes, setCargandoOrdenes] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const cargarOrdenes = async () => {
            setCargandoOrdenes(true);
            const token = getToken();

            try {
                const res = await fetch(`${API_URL}/reparaciones/ordenes/`, {
                    headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                });

                if (!isMounted) return;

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
                            modelo: o.equipo_detalle?.modelo || '',
                            estado: estadoTexto,
                            fecha_recepcion: o.fecha_recepcion,
                            fecha_cierre: o.fecha_cierre,
                            cliente: o.cliente_nombre || 'Cliente'
                        };
                    });
                    setOrdenes(mapped);
                }
            } catch (error) {
                console.error("Error cargando órdenes", error);
            } finally {
                if (isMounted) setCargandoOrdenes(false);
            }
        };

        cargarOrdenes();
        return () => { isMounted = false; };
    }, []);

    const metricasGlobales = useMemo(() => {
        const total = ordenes.length;
        const enProceso = ordenes.filter(o => ['Recibida', 'En diagnóstico', 'En reparación'].includes(o.estado)).length;
        const finalizadas = ordenes.filter(o => ['Finalizada', 'Entregada'].includes(o.estado)).length;
        const canceladas = ordenes.filter(o => o.estado === 'Cancelada').length;

        return { total, enProceso, finalizadas, canceladas };
    }, [ordenes]);

    const dataEstados = useMemo(() => {
        const conteo = {};
        ordenes.forEach(o => {
            conteo[o.estado] = (conteo[o.estado] || 0) + 1;
        });
        return Object.keys(conteo).map(key => ({ name: key, value: conteo[key] }));
    }, [ordenes]);

    const dataMarcas = useMemo(() => {
        const conteo = {};
        ordenes.forEach(o => {
            const key = o.marca || 'Desconocida';
            conteo[key] = (conteo[key] || 0) + 1;
        });
        return Object.keys(conteo)
            .map(nombre => ({ name: nombre, cantidad: conteo[nombre] }))
            .sort((a, b) => b.cantidad - a.cantidad)
            .slice(0, 5);
    }, [ordenes]);

    const dataTendencia = useMemo(() => {
        const periodos = generarPeriodos(periodo, CANTIDAD_POR_PERIODO[periodo]);
        const mapa = Object.fromEntries(periodos.map(p => [p.key, { label: p.label, recibidas: 0, completadas: 0 }]));

        ordenes.forEach(o => {
            const kIngreso = keyFecha(o.fecha_recepcion, periodo);
            if (kIngreso && mapa[kIngreso]) mapa[kIngreso].recibidas += 1;

            if (o.fecha_cierre && ['Finalizada', 'Entregada'].includes(o.estado)) {
                const kCierre = keyFecha(o.fecha_cierre, periodo);
                if (kCierre && mapa[kCierre]) mapa[kCierre].completadas += 1;
            }
        });

        return periodos.map(p => mapa[p.key]);
    }, [ordenes, periodo]);

    let nombreCompleto = 'Técnico';
    if (usuario) {
        if (usuario.first_name) {
            nombreCompleto = `${usuario.first_name} ${usuario.last_name || ''}`.trim();
        } else if (usuario.email) {
            nombreCompleto = usuario.email.split('@')[0];
        }
    }

    const tarjetas = [
        { label: 'Total Órdenes', value: metricasGlobales.total, sub: 'Histórico asignado', icon: <Box size={20} />, color: '#3b82f6' },
        { label: 'En Proceso', value: metricasGlobales.enProceso, sub: 'Requieren atención', icon: <Clock size={20} />, color: '#f59e0b' },
        { label: 'Completadas', value: metricasGlobales.finalizadas, sub: 'Finalizadas/Entregadas', icon: <CheckCircle2 size={20} />, color: '#10b981' },
        { label: 'Canceladas', value: metricasGlobales.canceladas, sub: 'Órdenes anuladas', icon: <AlertTriangle size={20} />, color: '#ef4444' }
    ];

    const subtituloPeriodo = SUBTITULO_PERIODO[periodo];

    if (cargandoSesion || cargandoOrdenes) {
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
                    Este es el resumen analítico de tus órdenes de reparación asignadas.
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

            {ordenes.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--white)', borderRadius: '12px', border: '1px dashed var(--light-gray)' }}>
                    <Wrench size={64} color="var(--light-gray)" style={{ margin: '0 auto 20px auto' }} />
                    <h3 style={{ color: 'var(--color-dark)', fontSize: '20px', marginBottom: '8px' }}>No tienes órdenes asignadas</h3>
                    <p style={{ color: 'var(--text-light)', maxWidth: '400px', margin: '0 auto' }}>Cuando se te asigne una reparación, podrás ver los detalles y métricas aquí.</p>
                </div>
            ) : (
                <>
                    <SectionHeading title="Análisis Global de Reparaciones" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px', marginBottom: '20px' }}>

                        <ChartCard icono={<PieIcon size={20} />} titulo="Distribución de Estados" subtitulo="Estado actual de las órdenes" color="#f1be26">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={dataEstados} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} innerRadius={70} paddingAngle={4}>
                                        {dataEstados.map((entry, idx) => (
                                            <Cell key={idx} fill={COLORES_ESTADO[entry.name] || COLORES[idx % COLORES.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} iconType="circle" />
                                </PieChart>
                            </ResponsiveContainer>
                        </ChartCard>

                        <ChartCard icono={<Layers size={20} />} titulo="Top Marcas Atendidas" subtitulo="Equipos con más reparaciones" color="#a855f7">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={dataMarcas} layout="vertical" margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                                    <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <YAxis dataKey="name" type="category" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={100} />
                                    <Tooltip content={<TooltipPersonalizado />} cursor={{ fill: 'rgba(168, 85, 247, 0.05)' }} />
                                    <Bar dataKey="cantidad" name="Órdenes" fill="#a855f7" radius={[0, 6, 6, 0]} barSize={25} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartCard>

                    </div>

                    <SectionHeading title="Historial de Actividad" />
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '24px' }}>

                        <ChartCard
                            icono={<TrendingUp size={20} />}
                            titulo="Flujo de Reparaciones"
                            subtitulo={subtituloPeriodo}
                            color="#2dd2f6"
                            acciones={<PeriodoSelector periodo={periodo} onChange={setPeriodo} />}
                        >
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={dataTendencia} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorRecibidas" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#2dd2f6" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#2dd2f6" stopOpacity={0.05} />
                                        </linearGradient>
                                        <linearGradient id="colorCompletadas" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                    <XAxis dataKey="label" tick={{ fontSize: periodo === 'dia' ? 10 : 12, fill: '#64748b' }} axisLine={false} tickLine={false} interval={periodo === 'dia' ? 1 : 0} />
                                    <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                                    <Tooltip content={<TooltipPersonalizado />} />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                    <Area type="monotone" dataKey="recibidas" name="Recibidas" stroke="#2dd2f6" fill="url(#colorRecibidas)" strokeWidth={3} />
                                    <Area type="monotone" dataKey="completadas" name="Completadas" stroke="#10b981" fill="url(#colorCompletadas)" strokeWidth={3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </ChartCard>

                    </div>
                </>
            )}
        </div>
    );
};

export default TecnicoDashboard;