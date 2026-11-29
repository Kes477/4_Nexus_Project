import { useState } from 'react';
import { Button, Modal } from '../../ui';
import {
    registrarEntrada,
    ajustarInventario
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

export default function MovimientoModal({
    inventario,
    tipo,
    onClose,
    onGuardado
}) {
    const entrada = tipo === 'entrada';
    const disponible = Number(inventario.cantidad_disponible);
    const reservado = Number(inventario.cantidad_reservada);

    const [cantidad, setCantidad] = useState('');
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    const numero = Number(cantidad);

    const valido = cantidad !== '' &&
        Number.isSafeInteger(numero) &&
        numero >= (entrada ? 1 : 0) &&
        numero <= 2147483647 &&
        (entrada || numero !== disponible) &&
        (entrada || Boolean(motivo.trim())) &&
        (!entrada || disponible + numero <= 2147483647);

    const resultado = valido
        ? (entrada ? disponible + numero : numero)
        : disponible;

    async function guardar(e) {
        e.preventDefault();

        if (!valido || guardando) return;

        setGuardando(true);
        setError('');

        try {
            const datos = entrada
                ? { cantidad: numero, motivo: motivo.trim() }
                : { conteo_real: numero, motivo: motivo.trim() };

            const respuesta = entrada
                ? await registrarEntrada(inventario.id, datos)
                : await ajustarInventario(inventario.id, datos);

            onGuardado(respuesta);
        } catch (err) {
            const datos = err.response?.data;

            setError(
                typeof datos === 'string'
                    ? datos
                    : datos
                        ? Object.values(datos).flat().join(' ')
                        : 'No fue posible registrar el movimiento.'
            );
        } finally {
            setGuardando(false);
        }
    }

    return (
        <Modal
            isOpen={true}
            title={entrada ? 'Registrar entrada' : 'Ajustar inventario'}
            onClose={() => !guardando && onClose()}
        >
            <form onSubmit={guardar} style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '18px'
            }}>
                <div style={{
                    padding: '16px',
                    border: '1px solid var(--light-gray)',
                    borderRadius: '8px'
                }}>
                    <strong>{inventario.producto}</strong>
                    <p>SKU: {inventario.sku}</p>
                    <p>Almacén: {inventario.almacen_nombre}</p>
                    <p>Disponible: {disponible}</p>
                    <p>Reservado: {reservado}</p>
                </div>

                <label>
                    {entrada
                        ? 'Cantidad de entrada *'
                        : 'Conteo real de unidades disponibles *'}

                    <input
                        type="number"
                        style={campo}
                        min={entrada ? 1 : 0}
                        max={2147483647}
                        step={1}
                        value={cantidad}
                        onChange={e => setCantidad(e.target.value)}
                        required
                        disabled={guardando}
                    />
                </label>

                {!entrada && (
                    <small>
                        No incluyas las unidades reservadas
                        en el conteo de unidades disponibles.
                    </small>
                )}

                <label>
                    {entrada ? 'Motivo (opcional)' : 'Motivo *'}

                    <textarea
                        style={campo}
                        value={motivo}
                        onChange={e => setMotivo(e.target.value)}
                        maxLength={255}
                        rows={3}
                        required={!entrada}
                        disabled={guardando}
                    />
                </label>

                {!entrada && cantidad !== '' &&
                    numero === disponible && (
                    <small>
                        El conteo coincide con la cantidad disponible.
                    </small>
                )}

                <div style={{
                    padding: '16px',
                    border: '1px solid var(--light-gray)',
                    borderRadius: '8px'
                }}>
                    <p>Disponible actual: {disponible}</p>
                    <p>Diferencia: {resultado - disponible}</p>
                    <strong>Disponible estimado: {resultado}</strong>
                    <p>Total estimado: {resultado + reservado}</p>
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
                        disabled={!valido || guardando}
                    >
                        {guardando
                            ? 'Guardando...'
                            : entrada
                                ? 'Registrar entrada'
                                : 'Confirmar ajuste'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
