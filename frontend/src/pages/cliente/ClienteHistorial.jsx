import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Package } from 'lucide-react';

import { Alert, Badge, Button, Loader, SectionHeading, Tabs } from '../../components/ui';
import MisAlquileres from '../../components/cliente/MisAlquileres';
import HistorialServicios from '../../components/cliente/HistorialServicios';
import { obtenerPedidos } from '../../api/pedidoService';
import { primerError } from '../../utils/errores';

const formatoLempiras = (valor) =>
    `L ${Number(valor).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const COLOR_PEDIDO = {
    PENDIENTE: 'warning', PAGADO: 'info', EN_PROCESO: 'info',
    ENVIADO: 'primary', ENTREGADO: 'success', CANCELADO: 'danger',
};

// Las pestañas: clave (para la URL/estado) y el texto que se muestra
const PESTANAS = [
    { clave: 'compras', nombre: 'Compras' },
    { clave: 'alquileres', nombre: 'Alquileres' },
    { clave: 'servicios', nombre: 'Servicios' },
];

/* Resumen de compras: el detalle completo (pagar, cancelar, factura) está en "Mis pedidos" */
function MisCompras() {
    const [pedidos, setPedidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let activo = true;
        obtenerPedidos()
            .then((lista) => activo && setPedidos(lista))
            .catch((err) => activo && setError(primerError(err)))
            .finally(() => activo && setCargando(false));
        return () => { activo = false; };
    }, []);

    if (cargando) return <Loader text="Cargando tus compras..." />;
    if (error) return <Alert type="danger" title="Atención" message={error} />;

    if (pedidos.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                <Package size={44} color="var(--light-gray)" />
                <p>Todavía no has hecho compras.</p>
                <Link to="/catalog"><Button variant="primary">Ver catálogo</Button></Link>
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {pedidos.map((p) => (
                <div key={p.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap',
                    background: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '10px', padding: '14px 18px',
                }}>
                    <div>
                        <strong style={{ color: 'var(--color-dark)' }}>Pedido #{p.id}</strong>
                        <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                            {new Date(p.fecha_pedido).toLocaleDateString('es-HN')} ·{' '}
                            {p.detalles.map((d) => d.producto).join(', ')}
                        </div>
                    </div>
                    <Badge text={p.estado_texto} color={COLOR_PEDIDO[p.estado_pedido] ?? 'dark'} />
                    <strong style={{ color: 'var(--color-dark)' }}>{formatoLempiras(p.total_final)}</strong>
                </div>
            ))}
            <Link to="/cliente/pedidos" style={{ color: 'var(--color-primary)', fontSize: '14px' }}>
                Ver detalle, pagar o descargar facturas en Mis pedidos →
            </Link>
        </div>
    );
}

export default function ClienteHistorial() {
    const { state } = useLocation();
    const inicial = PESTANAS.some((p) => p.clave === state?.pestana) ? state.pestana : 'compras';
    const [pestana, setPestana] = useState(inicial);

    return (
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '30px 20px' }}>
            <SectionHeading eyebrow="Mi cuenta" title="Mi historial" />

            <div style={{ marginBottom: '20px' }}>
                <Tabs
                    tabs={PESTANAS.map((p) => p.nombre)}
                    activeTab={PESTANAS.findIndex((p) => p.clave === pestana)}
                    onChange={(i) => setPestana(PESTANAS[i].clave)}
                />
            </div>

            {pestana === 'compras' && <MisCompras />}
            {pestana === 'alquileres' && <MisAlquileres />}
            {pestana === 'servicios' && <HistorialServicios />}
        </div>
    );
}