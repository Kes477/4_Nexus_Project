import { useState, useEffect, useMemo } from 'react';
import { Calendar, Clock, MessageSquare, AlertCircle, Smile, Meh, Frown, Star, CheckCircle2 } from 'lucide-react';
import { Loader, Alert, Badge, Stars, Tabs, Select } from '../../components/ui';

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

const FILTROS_CALIFICACION = [
    { id: 'TODOS', label: 'Todos' },
    { id: 'CALIFICADOS', label: 'Calificados' },
    { id: 'SIN_CALIFICAR', label: 'Sin calificar' },
];

const esServicioDePiloto = (item) => {
    const tipo = String(item?.tipo_servicio || '').toLowerCase();
    return !KEYWORDS_TECNICO.some((kw) => tipo.includes(kw));
};

const tieneCalificacion = (item) => {
    const val = item?.calificacion;
    return val !== null && val !== undefined && !isNaN(val) && Number(val) > 0;
};

const formatCategoria = (tipo) => {
    if (!tipo || tipo === 'TODOS') return 'Todas';
    return String(tipo)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());
};

const formatFecha = (fecha) => {
    if (!fecha) return '—';
    const d = new Date(`${String(fecha).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-HN', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
    });
};

export default function PilotoHistorial() {
    const [historial, setHistorial] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);
    const [filtroTipo, setFiltroTipo] = useState('TODOS');
    const [filtroCalificacion, setFiltroCalificacion] = useState('TODOS');

    useEffect(() => {
        let activo = true;
        const fetchHistorial = async () => {
            setCargando(true);
            setErrorMsg(null);
            try {
                const token = localStorage.getItem('access_token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

                const response = await fetch(`${API_URL}/pilotos/misiones/historial/`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });

                if (!response.ok) {
                    throw new Error('Error al cargar el historial. Verifica tu conexión.');
                }

                const data = await response.json();
                const lista = Array.isArray(data) ? data : data.results || [];
                if (activo) setHistorial(lista.filter(esServicioDePiloto));
            } catch (err) {
                if (activo) setErrorMsg(err.message);
            } finally {
                if (activo) setCargando(false);
            }
        };

        fetchHistorial();
        return () => {
            activo = false;
        };
    }, []);

    const metricas = useMemo(() => {
        const calificados = historial.filter(tieneCalificacion);
        const suma = calificados.reduce((acc, item) => acc + Number(item.calificacion), 0);
        const promedio = calificados.length > 0 ? (suma / calificados.length).toFixed(1) : '0.0';

        return {
            promedio,
            totalCalificados: calificados.length,
            totalServicios: historial.length,
        };
    }, [historial]);

    const colorPromedio = useMemo(() => {
        const val = parseFloat(metricas.promedio);
        if (val >= 4.1) return '#28a745';
        if (val >= 3.1) return '#ffc107';
        if (val >= 2.1) return '#fd7e14';
        if (val >= 1.1) return '#e67e22';
        return '#dc3545';
    }, [metricas.promedio]);

    const faceIcon = useMemo(() => {
        const val = parseFloat(metricas.promedio);
        const props = {
            size: 26,
            color: colorPromedio,
            stroke: colorPromedio,
            strokeWidth: 2.2,
        };

        if (val >= 4.1) return <Smile {...props} />;
        if (val >= 3.1) return <Meh {...props} />;
        return <Frown {...props} />;
    }, [metricas.promedio, colorPromedio]);

    const basePorCalificacion = useMemo(() => {
        if (filtroCalificacion === 'CALIFICADOS') {
            return historial.filter(tieneCalificacion);
        }
        if (filtroCalificacion === 'SIN_CALIFICAR') {
            return historial.filter((item) => !tieneCalificacion(item));
        }
        return historial;
    }, [historial, filtroCalificacion]);

    const conteosCalificacion = useMemo(() => {
        const base =
            filtroTipo === 'TODOS'
                ? historial
                : historial.filter((item) => item.tipo_servicio === filtroTipo);

        const calificados = base.filter(tieneCalificacion).length;
        return {
            TODOS: base.length,
            CALIFICADOS: calificados,
            SIN_CALIFICAR: base.length - calificados,
        };
    }, [historial, filtroTipo]);

    const opcionesCalificacion = useMemo(
        () =>
            FILTROS_CALIFICACION.map((f) => ({
                value: f.id,
                label: `${f.label} (${conteosCalificacion[f.id] || 0})`,
            })),
        [conteosCalificacion]
    );

    const categoriasDisponibles = useMemo(() => {
        const tipos = [...new Set(historial.map((item) => item.tipo_servicio).filter(Boolean))];
        return ['TODOS', ...tipos];
    }, [historial]);

    const conteosPorCategoria = useMemo(() => {
        const counts = { TODOS: basePorCalificacion.length };
        for (const item of basePorCalificacion) {
            if (item.tipo_servicio) {
                counts[item.tipo_servicio] = (counts[item.tipo_servicio] || 0) + 1;
            }
        }
        return counts;
    }, [basePorCalificacion]);

    const tabCategoriaLabels = useMemo(
        () =>
            categoriasDisponibles.map(
                (tipo) => `${formatCategoria(tipo)} (${conteosPorCategoria[tipo] || 0})`
            ),
        [categoriasDisponibles, conteosPorCategoria]
    );

    const historialFiltrado = useMemo(() => {
        if (filtroTipo === 'TODOS') return basePorCalificacion;
        return basePorCalificacion.filter((item) => item.tipo_servicio === filtroTipo);
    }, [basePorCalificacion, filtroTipo]);

    const activeCategoriaIndex = categoriasDisponibles.indexOf(filtroTipo);

    return (
        <div
            style={{
                padding: '24px 20px',
                backgroundColor: 'var(--bg-color)',
                minHeight: '100vh',
                fontFamily: "'Roboto', sans-serif",
            }}
        >
            <div className="section-container" style={{ maxWidth: '1140px', margin: '0 auto' }}>
                <div style={{ marginBottom: '24px' }}>
                    <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>
                        Registro de Calificaciones
                    </h1>
                    <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>
                        Consulta las valoraciones y comentarios anónimos sobre tus servicios de vuelo completados.
                    </p>
                </div>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '16px',
                        marginBottom: '24px',
                    }}
                >
                    <div
                        style={{
                            background: 'var(--white)',
                            padding: '16px 18px',
                            borderRadius: '10px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                        }}
                    >
                        <div>
                            <span
                                style={{
                                    display: 'block',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: 'var(--text-light)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    marginBottom: '6px',
                                }}
                            >
                                Promedio General
                            </span>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                                <span style={{ fontSize: '24px', fontWeight: '900', color: 'var(--color-dark)', lineHeight: 1 }}>
                                    {metricas.promedio}
                                </span>
                                <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: '600' }}>
                                    / 5.0
                                </span>
                            </div>
                        </div>
                        <div
                            style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '10px',
                                background: 'var(--bg-color)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            {faceIcon}
                        </div>
                    </div>

                    <div
                        style={{
                            background: 'var(--white)',
                            padding: '16px 18px',
                            borderRadius: '10px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                        }}
                    >
                        <div>
                            <span
                                style={{
                                    display: 'block',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: 'var(--text-light)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    marginBottom: '6px',
                                }}
                            >
                                Servicios Calificados
                            </span>
                            <span style={{ fontSize: '24px', fontWeight: '900', color: 'var(--color-dark)', lineHeight: 1 }}>
                                {metricas.totalCalificados}
                            </span>
                        </div>
                        <div
                            style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '10px',
                                background: 'rgba(255, 193, 7, 0.12)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <Star size={22} color="var(--color-warning)" />
                        </div>
                    </div>

                    <div
                        style={{
                            background: 'var(--white)',
                            padding: '16px 18px',
                            borderRadius: '10px',
                            border: '1px solid var(--light-gray)',
                            boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '12px',
                        }}
                    >
                        <div>
                            <span
                                style={{
                                    display: 'block',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    color: 'var(--text-light)',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                    marginBottom: '6px',
                                }}
                            >
                                Servicios Completados
                            </span>
                            <span style={{ fontSize: '24px', fontWeight: '900', color: 'var(--color-dark)', lineHeight: 1 }}>
                                {metricas.totalServicios}
                            </span>
                        </div>
                        <div
                            style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '10px',
                                background: 'rgba(4, 201, 166, 0.12)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <CheckCircle2 size={22} color="var(--color-primary)" />
                        </div>
                    </div>
                </div>

                <div
                    style={{
                        marginBottom: '24px',
                        background: 'var(--white)',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: '1px solid var(--light-gray)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '16px',
                        flexWrap: 'wrap',
                    }}
                >
                    {categoriasDisponibles.length > 1 && (
                        <div style={{ flex: 1, minWidth: '220px' }}>
                            <Tabs
                                tabs={tabCategoriaLabels}
                                activeTab={activeCategoriaIndex !== -1 ? activeCategoriaIndex : 0}
                                onChange={(index) => setFiltroTipo(categoriasDisponibles[index])}
                            />
                        </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
                        <span style={{ fontWeight: '600', color: 'var(--text-light)', fontSize: '12px' }}>
                            Calificación:
                        </span>
                        <div style={{ width: '190px' }}>
                            <Select
                                options={opcionesCalificacion}
                                value={filtroCalificacion}
                                onChange={(e) => setFiltroCalificacion(e.target.value)}
                                variant="dark"
                            />
                        </div>
                    </div>
                </div>

                {errorMsg && (
                    <div style={{ marginBottom: '20px' }}>
                        <Alert
                            type="danger"
                            title="Ha ocurrido un error"
                            message={errorMsg}
                            onClose={() => setErrorMsg(null)}
                        />
                    </div>
                )}

                {cargando ? (
                    <Loader text="Cargando calificaciones..." />
                ) : historialFiltrado.length === 0 ? (
                    <div
                        style={{
                            textAlign: 'center',
                            padding: '60px 20px',
                            color: 'var(--text-light)',
                            background: 'var(--white)',
                            borderRadius: '12px',
                            border: '1px dashed var(--light-gray)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <AlertCircle size={48} color="var(--light-gray)" style={{ marginBottom: '16px', opacity: 0.5 }} />
                        <h3 style={{ color: 'var(--color-dark)', fontSize: '18px', marginBottom: '8px' }}>
                            No hay registros disponibles
                        </h3>
                        <p style={{ fontSize: '14px', maxWidth: '400px', margin: 0 }}>
                            No se encontraron servicios completados con los filtros seleccionados.
                        </p>
                    </div>
                ) : (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                            gap: '16px',
                        }}
                    >
                        {historialFiltrado.map((servicio) => {
                            const tieneCalificacionValida = tieneCalificacion(servicio);

                            return (
                                <div
                                    key={servicio.id}
                                    style={{
                                        background: 'var(--white)',
                                        borderRadius: '10px',
                                        border: '1px solid var(--light-gray)',
                                        boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        flexDirection: 'column',
                                    }}
                                >
                                    <div
                                        style={{
                                            padding: '14px 16px',
                                            borderBottom: '1px solid var(--light-gray)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            gap: '10px',
                                            backgroundColor: 'var(--bg-color)',
                                        }}
                                    >
                                        <div>
                                            <span
                                                style={{
                                                    display: 'block',
                                                    fontSize: '10px',
                                                    fontWeight: '700',
                                                    color: 'var(--text-light)',
                                                    textTransform: 'uppercase',
                                                    letterSpacing: '0.5px',
                                                }}
                                            >
                                                MIS-{String(servicio.id).padStart(4, '0')}
                                            </span>
                                            <h3
                                                style={{
                                                    margin: '2px 0 0 0',
                                                    color: 'var(--color-dark)',
                                                    fontSize: '15px',
                                                    fontWeight: '800',
                                                }}
                                            >
                                                {formatCategoria(servicio.tipo_servicio)}
                                            </h3>
                                        </div>

                                        <div>
                                            {tieneCalificacionValida ? (
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: '8px',
                                                        background: 'rgba(255, 193, 7, 0.12)',
                                                        padding: '5px 10px',
                                                        borderRadius: '20px',
                                                    }}
                                                >
                                                    <Stars rating={Math.round(Number(servicio.calificacion))} />
                                                    <span
                                                        style={{
                                                            fontWeight: '900',
                                                            color: 'var(--color-warning)',
                                                            fontSize: '13px',
                                                        }}
                                                    >
                                                        {Number(servicio.calificacion).toFixed(1)}
                                                    </span>
                                                </div>
                                            ) : (
                                                <Badge text="Sin calificar" color="warning" />
                                            )}
                                        </div>
                                    </div>

                                    <div
                                        style={{
                                            padding: '16px',
                                            display: 'flex',
                                            flexDirection: 'column',
                                            gap: '12px',
                                            flex: 1,
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                gap: '8px',
                                                color: 'var(--text-light)',
                                                fontSize: '12px',
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Calendar size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                                                <span>
                                                    Fecha:{' '}
                                                    <strong style={{ color: 'var(--color-dark)' }}>
                                                        {formatFecha(servicio.fecha_programada)}
                                                    </strong>
                                                </span>
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <Clock size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                                                <span>
                                                    Duración:{' '}
                                                    <strong style={{ color: 'var(--color-dark)' }}>
                                                        {servicio.duracion ? `${servicio.duracion} h` : 'No registrada'}
                                                    </strong>
                                                </span>
                                            </div>
                                        </div>

                                        {servicio.comentario ? (
                                            <div
                                                style={{
                                                    background: 'var(--bg-color)',
                                                    padding: '12px',
                                                    borderRadius: '8px',
                                                    border: '1px solid var(--light-gray)',
                                                    display: 'flex',
                                                    gap: '10px',
                                                    alignItems: 'flex-start',
                                                    marginTop: 'auto',
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        width: '26px',
                                                        height: '26px',
                                                        borderRadius: '50%',
                                                        background: 'var(--white)',
                                                        border: '1px solid var(--light-gray)',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center',
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <MessageSquare size={13} color="var(--color-primary)" />
                                                </div>
                                                <div style={{ flex: 1 }}>
                                                    <span
                                                        style={{
                                                            display: 'block',
                                                            fontSize: '10px',
                                                            fontWeight: '800',
                                                            textTransform: 'uppercase',
                                                            letterSpacing: '0.4px',
                                                            color: 'var(--text-light)',
                                                            marginBottom: '4px',
                                                        }}
                                                    >
                                                        Comentario anónimo
                                                    </span>
                                                    <p
                                                        style={{
                                                            margin: 0,
                                                            color: 'var(--color-dark)',
                                                            fontSize: '13px',
                                                            lineHeight: '1.5',
                                                        }}
                                                    >
                                                        {servicio.comentario}
                                                    </p>
                                                </div>
                                            </div>
                                        ) : (
                                            <div
                                                style={{
                                                    fontSize: '12px',
                                                    color: 'var(--text-light)',
                                                    fontStyle: 'italic',
                                                    marginTop: 'auto',
                                                }}
                                            >
                                                Sin comentarios adicionales.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}