import { useState } from 'react';
import { Button, Modal } from '../../ui';
import {
    crearAlmacen,
    editarAlmacen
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

export default function AlmacenModal({
    almacen,
    onClose,
    onGuardado
}) {
    const [nombre, setNombre] = useState(almacen?.nombre || '');
    const [direccion, setDireccion] = useState(almacen?.direccion || '');
    const [activo, setActivo] = useState(almacen?.activo ?? true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    async function guardar(evento) {
        evento.preventDefault();

        if (guardando) return;

        setError('');

        if (!nombre.trim() || !direccion.trim()) {
            setError('Completa todos los campos obligatorios.');
            return;
        }

        setGuardando(true);

        try {
            const datos = {
                nombre: nombre.trim(),
                direccion: direccion.trim(),
                activo
            };

            const resultado = almacen
                ? await editarAlmacen(almacen.id, datos)
                : await crearAlmacen(datos);

            onGuardado(resultado);

        } catch (err) {
            const datos = err.response?.data;

            setError(
                datos?.nombre
                    ? 'No se pudo guardar el nombre. Verifica que no exista otro almacén con ese nombre.'
                    : datos?.detail ||
                      'No fue posible guardar el almacén.'
            );
        } finally {
            setGuardando(false);
        }
    }

    return (
        <Modal
            isOpen={true}
            onClose={() => !guardando && onClose()}
            title={almacen ? 'Editar almacén' : 'Registrar almacén'}
        >
            <form onSubmit={guardar} style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '18px'
            }}>
                <label>
                    Nombre del almacén *
                    <input
                        style={campo}
                        value={nombre}
                        onChange={e => setNombre(e.target.value)}
                        maxLength={100}
                        required
                        disabled={guardando}
                    />
                </label>

                <label>
                    Dirección *
                    <textarea
                        style={campo}
                        value={direccion}
                        onChange={e => setDireccion(e.target.value)}
                        maxLength={255}
                        rows={3}
                        required
                        disabled={guardando}
                    />
                </label>

                <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px'
                }}>
                    <input
                        type="checkbox"
                        checked={activo}
                        onChange={e => setActivo(e.target.checked)}
                        disabled={guardando}
                    />
                    Almacén activo
                </label>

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
                        disabled={guardando}
                    >
                        {guardando ? 'Guardando...' : 'Guardar almacén'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
