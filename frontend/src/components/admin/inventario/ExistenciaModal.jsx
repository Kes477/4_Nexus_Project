import { useEffect, useState } from 'react';
import { Button, Modal } from '../../ui';
import {
    registrarExistencia,
    listarVariantesDisponibles
} from '../../../api/inventarioService';

const campo = {
    width: '100%',
    padding: '12px',
    border: '1px solid var(--light-gray)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-color)',
    color: 'var(--color-dark)',
    boxSizing: 'border-box'
};

export default function ExistenciaModal({
    almacenes,
    onClose,
    onGuardado
}) {
    const [almacen, setAlmacen] = useState('');
    const [variante, setVariante] = useState('');
    const [ubicacion, setUbicacion] = useState('');
    const [variantes, setVariantes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    const activos = almacenes.filter(a => a.activo);

    useEffect(() => {
        const controller = new AbortController();

        listarVariantesDisponibles(controller.signal)
            .then(datos => {
                if (!controller.signal.aborted) {
                    setVariantes(datos);
                }
            })
            .catch(() => {
                if (!controller.signal.aborted) {
                    setError('No fue posible consultar los productos.');
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setCargando(false);
                }
            });

        return () => controller.abort();
    }, []);

    async function guardar(e) {
        e.preventDefault();

        if (guardando || !almacen || !variante) return;

        setGuardando(true);
        setError('');

        try {
            const resultado = await registrarExistencia({
                almacen: Number(almacen),
                variante: Number(variante),
                ubicacion_pasillo: ubicacion.trim()
            });

            onGuardado(resultado);
        } catch (err) {
            const datos = err.response?.data;

            const mensaje = typeof datos === 'string'
                ? datos
                : datos
                    ? Object.values(datos).flat().join(' ')
                    : 'No fue posible registrar la existencia.';

            setError(mensaje);
        } finally {
            setGuardando(false);
        }
    }

    return (
        <Modal
            isOpen={true}
            title="Registrar existencia"
            onClose={() => !guardando && onClose()}
        >
            <form onSubmit={guardar} style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '18px'
            }}>
                <label>
                    Almacén *
                    <select
                        style={campo}
                        value={almacen}
                        onChange={e => setAlmacen(e.target.value)}
                        required
                        disabled={guardando}
                    >
                        <option value="">
                            Seleccionar almacén
                        </option>

                        {activos.map(a => (
                            <option key={a.id} value={a.id}>
                                {a.nombre}
                            </option>
                        ))}
                    </select>
                </label>

                {activos.length === 0 && (
                    <p>No hay almacenes activos disponibles.</p>
                )}

                <label>
                    Producto / Variante (SKU) *
                    <select
                        style={campo}
                        value={variante}
                        onChange={e => setVariante(e.target.value)}
                        required
                        disabled={cargando || guardando}
                    >
                        <option value="">
                            {cargando
                                ? 'Cargando productos...'
                                : 'Seleccionar producto'}
                        </option>

                        {variantes.map(v => (
                            <option key={v.id} value={v.id}>
                                {v.producto} - {v.sku}
                            </option>
                        ))}
                    </select>
                </label>

                {!cargando && variantes.length === 0 && !error && (
                    <p style={{ color: 'var(--text-light)' }}>
                        No hay artículos físicos activos
                        registrados en el catálogo.
                    </p>
                )}

                <label>
                    Ubicación dentro del almacén
                    <input
                        style={campo}
                        value={ubicacion}
                        onChange={e => setUbicacion(e.target.value)}
                        maxLength={50}
                        placeholder="Pasillo A, estante 03"
                        disabled={guardando}
                    />
                </label>

                <div style={{
                    padding: '16px',
                    border: '1px solid var(--light-gray)',
                    borderRadius: '8px'
                }}>
                    <p>Cantidad disponible inicial: 0</p>
                    <p>Cantidad reservada inicial: 0</p>
                    <small>
                        Las cantidades se actualizarán mediante
                        los movimientos de inventario.
                    </small>
                </div>

                {error && (
                    <p role="alert" style={{ color: '#dc2626' }}>
                        {error}
                    </p>
                )}

                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '12px'
                }}>
                    <Button
                        type="button"
                        variant="outline-dark"
                        onClick={onClose}
                        disabled={guardando}
                    >
                        Cancelar
                    </Button>

                    <Button
                        type="submit"
                        variant="primary"
                        disabled={
                            cargando || guardando ||
                            !almacen || !variante
                        }
                    >
                        {guardando
                            ? 'Guardando...'
                            : 'Registrar existencia'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
