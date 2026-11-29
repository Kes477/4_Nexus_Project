import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CalendarDays, MapPin } from 'lucide-react';

import { Alert, Button, Loader, SectionHeading } from '../../components/ui';
import PagarPedidoModal from '../../components/cliente/PagarPedidoModal';
import { cotizarAlquiler, crearAlquiler } from '../../api/alquilerService';
import { obtenerDirecciones } from '../../api/direccionService';
import { getProducto } from '../../api/droneService';
import { primerError } from '../../utils/errores';

const formatoLempiras = (valor) =>
    `L ${Number(valor).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;


const fechaLocal = (dias = 0) => {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + dias);
    fecha.setMinutes(fecha.getMinutes() - fecha.getTimezoneOffset());
    return fecha.toISOString().slice(0, 10);
};

const panelStyle = {
    background: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '12px',
    padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px',
};
const campoStyle = {
    width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid var(--light-gray)',
    background: 'var(--bg-color)', color: 'var(--color-dark)', boxSizing: 'border-box',
};
const etiquetaStyle = { display: 'block', fontSize: '12px', fontWeight: 'bold', color: 'var(--color-dark)', marginBottom: '4px' };
const filaStyle = { display: 'flex', justifyContent: 'space-between', fontSize: '14px', color: 'var(--text-light)' };

export default function ClienteAlquilar() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const producto = state?.producto ?? null;

    const [variantes, setVariantes] = useState([]);
    const [varianteId, setVarianteId] = useState(state?.varianteId ? String(state.varianteId) : '');
    const [direcciones, setDirecciones] = useState([]);
    const [direccionId, setDireccionId] = useState('');
    const [inicio, setInicio] = useState(fechaLocal(1));
    const [fin, setFin] = useState(fechaLocal(3));

    const [cargando, setCargando] = useState(Boolean(producto));
    const [error, setError] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [alquiler, setAlquiler] = useState(null);       // creado, esperando pago
    const [mostrarPago, setMostrarPago] = useState(false);
    const [pedidoPagado, setPedidoPagado] = useState(null);  // respuesta del último intento de pago

    // 1. Versiones que se alquilan y direcciones del cliente
    useEffect(() => {
        if (!producto) return undefined;
        let activo = true;

        Promise.all([getProducto(producto.id), obtenerDirecciones()])
            .then(([detalle, listaDirecciones]) => {
                if (!activo) return;
                const alquilables = (detalle.variantes ?? []).filter((v) => v.precio_alquiler_dia);
                setVariantes(alquilables);
                setVarianteId((actual) =>
                    alquilables.some((v) => String(v.id) === actual) ? actual : String(alquilables[0]?.id ?? '')
                );
                setDirecciones(listaDirecciones);
                const principal = listaDirecciones.find((d) => d.es_principal) ?? listaDirecciones[0];
                setDireccionId(principal ? String(principal.id) : '');
            })
            .catch((err) => activo && setError(primerError(err)))
            .finally(() => activo && setCargando(false));

        return () => { activo = false; };
    }, [producto]);

    // 2. Cotización: se pide cada vez que cambian la versión o las fechas.
    //    Se guarda junto con su "clave" para no mostrar el precio de otras fechas.
    const clave = varianteId && inicio && fin ? `${varianteId}|${inicio}|${fin}` : null;
    const [cotizacion, setCotizacion] = useState({ clave: null, datos: null, error: null });

    useEffect(() => {
        if (!clave) return undefined;
        let activo = true;

        cotizarAlquiler({ variante: varianteId, fecha_inicio: inicio, fecha_fin: fin })
            .then((datos) => activo && setCotizacion({ clave, datos, error: null }))
            .catch((err) => activo && setCotizacion({ clave, datos: null, error: primerError(err) }));

        return () => { activo = false; };
    }, [clave, varianteId, inicio, fin]);

    const actual = cotizacion.clave === clave ? cotizacion : { datos: null, error: null };
    const hayUnidad = actual.datos && actual.datos.unidades_libres > 0;

    const alquilar = async () => {
        setError(null);
        setEnviando(true);
        try {
            const creado = await crearAlquiler({
                variante: Number(varianteId),
                fecha_inicio: inicio,
                fecha_fin: fin,
                direccion: Number(direccionId),
            });
            setAlquiler(creado);
            setMostrarPago(true);
        } catch (err) {
            setError(primerError(err));
        } finally {
            setEnviando(false);
        }
    };

    if (!producto) {
        return (
            <div style={{ maxWidth: '700px', margin: '0 auto', padding: '30px 20px' }}>
                <Alert type="info" title="Elige un dron" message="Para alquilar, abre un dron en el catálogo y pulsa «Alquilar»." />
                <div style={{ marginTop: '16px' }}><Link to="/catalog"><Button variant="primary">Ir al catálogo</Button></Link></div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '30px 20px' }}>
            <button
                type="button"
                onClick={() => navigate('/catalog')}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: 'var(--text-light)', cursor: 'pointer', marginBottom: '10px' }}
            >
                <ArrowLeft size={16} /> Volver al catálogo
            </button>

            <SectionHeading eyebrow="Alquiler" title={`Alquilar ${producto.nombre}`} />

            {error && (
                <div style={{ marginBottom: '16px' }}>
                    <Alert type="danger" title="Atención" message={error} onClose={() => setError(null)} />
                </div>
            )}

            {alquiler && !mostrarPago && alquiler.estado === 'PENDIENTE' && (
                <div style={{ marginBottom: '16px' }}>
                    <Alert
                        type="warning"
                        title="Alquiler pendiente de pago"
                        message={`Tu alquiler #${alquiler.id} quedó apartado. Págalo desde Mi historial → Alquileres o desde Mis pedidos (pedido #${alquiler.pedido}).`}
                    />
                </div>
            )}

            {cargando ? (
                <Loader text="Cargando opciones de alquiler..." />
            ) : variantes.length === 0 ? (
                <Alert type="info" title="No disponible" message="Este dron no tiene versiones disponibles para alquiler." />
            ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
                    {/* ---------- Datos del alquiler ---------- */}
                    <div style={{ ...panelStyle, flex: '1 1 320px' }}>
                        <div>
                            <label style={etiquetaStyle}>Versión</label>
                            <select style={campoStyle} value={varianteId} onChange={(e) => setVarianteId(e.target.value)}>
                                {variantes.map((v) => (
                                    <option key={v.id} value={v.id}>
                                        {v.sku} — {formatoLempiras(v.precio_alquiler_dia)} / día
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div>
                                <label style={etiquetaStyle}><CalendarDays size={12} /> Desde</label>
                                <input type="date" style={campoStyle} value={inicio} min={fechaLocal(0)}
                                    onChange={(e) => setInicio(e.target.value)} />
                            </div>
                            <div>
                                <label style={etiquetaStyle}><CalendarDays size={12} /> Hasta (devolución)</label>
                                <input type="date" style={campoStyle} value={fin} min={inicio}
                                    onChange={(e) => setFin(e.target.value)} />
                            </div>
                        </div>

                        <div>
                            <label style={etiquetaStyle}><MapPin size={12} /> Dirección de entrega</label>
                            {direcciones.length === 0 ? (
                                <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0 }}>
                                    No tienes direcciones. <Link to="/cliente/perfil" style={{ color: 'var(--color-primary)' }}>Agrega una en tu perfil</Link>.
                                </p>
                            ) : (
                                <select style={campoStyle} value={direccionId} onChange={(e) => setDireccionId(e.target.value)}>
                                    {direcciones.map((d) => (
                                        <option key={d.id} value={d.id}>{d.linea_direccion1} — {d.ubicacion_texto}</option>
                                    ))}
                                </select>
                            )}
                        </div>
                    </div>

                    {/* ---------- Precio (calculado por el backend) ---------- */}
                    <div style={{ ...panelStyle, flex: '1 1 280px' }}>
                        <h3 style={{ margin: 0, color: 'var(--color-dark)' }}>Resumen</h3>

                        {actual.error && <Alert type="danger" title="Fechas no válidas" message={actual.error} />}

                        {!actual.datos && !actual.error && (
                            <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>Calculando...</span>
                        )}

                        {actual.datos && (
                            <>
                                <div style={filaStyle}>
                                    <span>{actual.datos.dias} día(s) × {formatoLempiras(actual.datos.precio_dia)}</span>
                                    <span>{formatoLempiras(actual.datos.subtotal)}</span>
                                </div>
                                <div style={filaStyle}><span>Entrega y recogida</span><span>{formatoLempiras(actual.datos.costo_envio)}</span></div>
                                <div style={filaStyle}><span>ISV</span><span>{formatoLempiras(actual.datos.total_impuestos)}</span></div>
                                <hr style={{ border: 'none', borderTop: '1px solid var(--light-gray)', width: '100%' }} />
                                <div style={{ ...filaStyle, fontWeight: 'bold', color: 'var(--color-dark)', fontSize: '16px' }}>
                                    <span>Total</span><span style={{ color: 'var(--color-primary)' }}>{formatoLempiras(actual.datos.total_final)}</span>
                                </div>
                                <small style={{ color: hayUnidad ? 'var(--text-light)' : 'var(--color-danger)' }}>
                                    {hayUnidad
                                        ? `${actual.datos.unidades_libres} dron(es) libre(s) en esas fechas.`
                                        : 'No hay drones libres en esas fechas. Prueba con otras.'}
                                </small>
                            </>
                        )}

                        <small style={{ color: 'var(--text-light)' }}>
                            Si lo devuelves tarde o con daños, se generará un cargo adicional.
                        </small>

                        <Button
                            variant="primary"
                            onClick={alquilar}
                            disabled={!hayUnidad || !direccionId || enviando || Boolean(alquiler)}
                        >
                            {enviando ? 'Reservando...' : 'Alquilar y pagar'}
                        </Button>
                    </div>
                </div>
            )}

            {/* El mismo modal de pago de "Mis pedidos"; el alquiler se paga por adelantado */}
            {alquiler && mostrarPago && (
                <PagarPedidoModal
                    pedido={{ id: alquiler.pedido, total_final: alquiler.total }}
                    formasExcluidas={['CONTRA_ENTREGA']}
                    onPagado={setPedidoPagado}
                    onClose={() => {
                        setMostrarPago(false);
                        // puede_pagar = false -> ya se pagó o hay una transferencia en revisión
                        if (pedidoPagado && !pedidoPagado.puede_pagar) {
                            navigate('/cliente/historial', { state: { pestana: 'alquileres' } });
                        }
                    }}
                />
            )}
        </div>
    );
}
