import { useEffect, useState } from 'react';
import { Button } from '../../ui';
import { listarMovimientos } from '../../../api/inventarioService';

const celda = {
    padding: '12px',
    textAlign: 'left',
    borderBottom: '1px solid var(--light-gray)'
};

const campo = {
    padding: '10px',
    border: '1px solid var(--light-gray)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-color)',
    color: 'var(--color-dark)'
};

const etiquetas = {
    ENTRADA: 'Entrada',
    SALIDA: 'Salida',
    AJUSTE: 'Ajuste',
    RESERVA: 'Reserva',
    LIBERACION: 'Liberación de reserva'
};

export default function Kardex({
    inventarios,
    inventarioId = null
}) {
    const [movimientos, setMovimientos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [tipo, setTipo] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [recarga, setRecarga] = useState(0);

    useEffect(() => {
        const controller = new AbortController();

        async function cargar() {
            setCargando(true);
            setError('');

            try {
                let pagina = 1;
                let registros = [];

                while (true) {
                    const datos = await listarMovimientos(
                        {
                            page: pagina,
                            ...(inventarioId
                                ? { inventario: inventarioId }
                                : {})
                        },
                        controller.signal
                    );

                    if (Array.isArray(datos)) {
                        registros = datos;
                        break;
                    }

                    if (!Array.isArray(datos.results)) {
                        throw new Error('Respuesta no reconocida.');
                    }

                    registros.push(...datos.results);

                    if (!datos.next) break;

                    pagina += 1;
                }

                if (!controller.signal.aborted) {
                    setMovimientos(registros);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError('No fue posible consultar los movimientos.');
                }
            } finally {
                if (!controller.signal.aborted) {
                    setCargando(false);
                }
            }
        }

        cargar();

        return () => controller.abort();
    }, [inventarioId, recarga]);

    const mapa = new Map(
        inventarios.map(i => [String(i.id), i])
    );

    const filtrados = movimientos.filter(m => {
        if (inventarioId &&
            String(m.inventario) !== String(inventarioId)) {
            return false;
        }

        if (tipo && m.tipo !== tipo) return false;

        const item = mapa.get(String(m.inventario));

        const texto = [
            (m.producto || item?.producto),
            (m.sku || item?.sku),
            (m.almacen_nombre || item?.almacen_nombre),
            m.usuario,
            m.motivo
        ].join(' ').toLowerCase();

        return texto.includes(busqueda.trim().toLowerCase());
    });

    return (
        <div style={{ marginTop: '24px' }}>
            <h2>Historial de movimientos</h2>

            <div style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '20px'
            }}>
                <input
                    style={{ ...campo, flex: 1 }}
                    placeholder="Buscar producto, SKU, usuario o motivo"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                />

                <select
                    style={campo}
                    value={tipo}
                    onChange={e => setTipo(e.target.value)}
                >
                    <option value="">Todos los movimientos</option>

                    {Object.entries(etiquetas).map(([valor, nombre]) => (
                        <option key={valor} value={valor}>
                            {nombre}
                        </option>
                    ))}
                </select>

                <Button
                    variant="outline-dark"
                    disabled={cargando}
                    onClick={() => setRecarga(n => n + 1)}
                >
                    Actualizar
                </Button>
            </div>

            {cargando ? (
                <p>Cargando movimientos...</p>
            ) : error ? (
                <p role="alert" style={{ color: '#dc2626' }}>
                    {error}
                </p>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table style={{
                        width: '100%',
                        borderCollapse: 'collapse'
                    }}>
                        <thead>
                            <tr>
                                {[
                                    'Fecha', 'Producto / SKU',
                                    'Almacén', 'Movimiento',
                                    'Cantidad', 'Motivo', 'Usuario'
                                ].map(t => (
                                    <th key={t} style={celda}>{t}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filtrados.map(m => {
                                const item = mapa.get(String(m.inventario));

                                return (
                                    <tr key={m.id}>
                                        <td style={celda}>
                                            {new Date(m.fecha).toLocaleString('es-HN')}
                                        </td>
                                        <td style={celda}>
                                            <strong>
                                                {(m.producto || item?.producto) || 'Inventario #' + m.inventario}
                                            </strong>
                                            <div>{(m.sku || item?.sku)}</div>
                                        </td>
                                        <td style={celda}>
                                            {(m.almacen_nombre || item?.almacen_nombre) || '—'}
                                        </td>
                                        <td style={celda}>
                                            {etiquetas[m.tipo] || m.tipo_display}
                                        </td>
                                        <td style={celda}>
                                            {m.tipo === 'AJUSTE' && m.cantidad > 0
                                                ? '+' + m.cantidad
                                                : m.cantidad}
                                        </td>
                                        <td style={celda}>
                                            {m.motivo || '—'}
                                        </td>
                                        <td style={celda}>
                                            {m.usuario || 'Sistema'}
                                        </td>
                                    </tr>
                                );
                            })}

                            {filtrados.length === 0 && (
                                <tr>
                                    <td colSpan={7} style={{
                                        ...celda,
                                        textAlign: 'center'
                                    }}>
                                        No hay movimientos registrados.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
