import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Plane } from 'lucide-react';

import { Alert, Badge, Button, Loader } from '../ui';
import PagarPedidoModal from './PagarPedidoModal';
import { obtenerAlquileres } from '../../api/alquilerService';
import { primerError } from '../../utils/errores';

const formatoLempiras = (valor) =>
    `L ${Number(valor).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatoFecha = (fecha) =>
    new Date(`${fecha}T00:00:00`).toLocaleDateString('es-HN', { day: 'numeric', month: 'short', year: 'numeric' });

const COLOR_ESTADO = {
    PENDIENTE: 'warning',
    RESERVADO: 'info',
    EN_CURSO: 'primary',
    DEVUELTO: 'success',
    CANCELADO: 'danger',
};

const ETAPAS = ['RESERVADO', 'EN_CURSO', 'DEVUELTO'];

const tarjetaStyle = {
    background: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '12px',
    padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '10px',
};
const datoStyle = { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' };

// Días que faltan para devolverlo (negativo = atrasado)
const diasParaDevolver = (fechaFin) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return Math.round((new Date(`${fechaFin}T00:00:00`) - hoy) / 86400000);
};

function Progreso({ estado }) {
    if (!ETAPAS.includes(estado)) return null;
    const posicion = ETAPAS.indexOf(estado);
    return (
        <div style={{ display: 'flex', gap: '6px', fontSize: '12px', flexWrap: 'wrap' }}>
            {ETAPAS.map((etapa, i) => (
                <span key={etapa} style={{ color: i <= posicion ? 'var(--color-primary)' : 'var(--text-light)', fontWeight: i === posicion ? 'bold' : 'normal' }}>
                    {i <= posicion ? '●' : '○'} {{ RESERVADO: 'Reservado', EN_CURSO: 'En curso', DEVUELTO: 'Devuelto' }[etapa]}
                    {i < ETAPAS.length - 1 && ' →'}
                </span>
            ))}
        </div>
    );
}


export default function MisAlquileres() {
    const [alquileres, setAlquileres] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);
    const [aPagar, setAPagar] = useState(null);     // { id, total_final } del pedido a pagar
    const [version, setVersion] = useState(0);      // cambia → se recarga la lista

    useEffect(() => {
        let activo = true;
        obtenerAlquileres()
            .then((lista) => activo && setAlquileres(lista))
            .catch((err) => activo && setError(primerError(err)))
            .finally(() => activo && setCargando(false));
        return () => { activo = false; };
    }, [version]);

    if (cargando) return <Loader text="Cargando tus alquileres..." />;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {error && <Alert type="danger" title="Atención" message={error} onClose={() => setError(null)} />}

            {alquileres.length === 0 && (
                <div style={{ ...tarjetaStyle, alignItems: 'center', padding: '40px 20px' }}>
                    <Plane size={44} color="var(--light-gray)" />
                    <p style={{ color: 'var(--text-light)', margin: 0 }}>Todavía no has alquilado drones.</p>
                    <Link to="/catalog"><Button variant="primary">Ver catálogo</Button></Link>
                </div>
            )}

            {alquileres.map((a) => {
                const faltan = diasParaDevolver(a.fecha_fin);
                return (
                    <div key={a.id} style={tarjetaStyle}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                            <div>
                                <strong style={{ color: 'var(--color-dark)' }}>{a.producto}</strong>
                                <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>Alquiler #{a.id} · {a.sku}</div>
                            </div>
                            <Badge text={a.estado_texto} color={COLOR_ESTADO[a.estado] ?? 'dark'} />
                            <strong style={{ color: 'var(--color-dark)' }}>{formatoLempiras(a.total)}</strong>
                        </div>

                        <Progreso estado={a.estado} />

                        <div style={datoStyle}>
                            <CalendarDays size={15} color="var(--color-primary)" />
                            {formatoFecha(a.fecha_inicio)} → {formatoFecha(a.fecha_fin)} ({a.dias} día{a.dias === 1 ? '' : 's'})
                        </div>
                        {a.direccion_texto && (
                            <div style={datoStyle}><MapPin size={15} color="var(--color-primary)" /> {a.direccion_texto}</div>
                        )}

                        {a.estado === 'EN_CURSO' && (
                            <small style={{ color: faltan < 0 ? 'var(--color-danger)' : 'var(--text-light)' }}>
                                {faltan > 0 && `Faltan ${faltan} día(s) para devolverlo.`}
                                {faltan === 0 && 'Hoy es el día de devolución.'}
                                {faltan < 0 && `Atrasado ${-faltan} día(s): se cobrará un cargo por cada día extra.`}
                            </small>
                        )}

                        {a.cargos && (
                            <small style={{ color: a.cargos_estado === 'PENDIENTE' ? 'var(--color-danger)' : 'var(--text-light)' }}>
                                Cargos por retraso o daños: {formatoLempiras(a.cargos)}
                                {a.cargos_estado === 'PENDIENTE' ? ' (pendiente de pago)' : ' (pagados)'}
                            </small>
                        )}

                        {(a.pedido_estado === 'PENDIENTE' && a.estado === 'PENDIENTE') || a.cargos_estado === 'PENDIENTE' ? (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {a.estado === 'PENDIENTE' && (
                                    <Button variant="primary" size="sm" onClick={() => setAPagar({ id: a.pedido, total_final: a.total })}>
                                        Pagar alquiler
                                    </Button>
                                )}
                                {a.cargos_estado === 'PENDIENTE' && (
                                    <Button variant="danger" size="sm" onClick={() => setAPagar({ id: a.pedido_cargos, total_final: a.cargos })}>
                                        Pagar cargos
                                    </Button>
                                )}
                            </div>
                        ) : null}
                    </div>
                );
            })}

            {aPagar && (
                <PagarPedidoModal
                    pedido={aPagar}
                    formasExcluidas={['CONTRA_ENTREGA']}
                    onPagado={() => {}}
                    onClose={() => {
                        setAPagar(null);
                        setVersion((v) => v + 1);   // recarga: el estado pudo cambiar
                    }}
                />
            )}
        </div>
    );
}
