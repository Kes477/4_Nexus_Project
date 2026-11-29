import { useEffect, useState } from 'react';
import { Button, Modal } from '../../ui';
import {
    getDrones,
    actualizarEstadoDron
} from '../../../api/inventarioService';

const estados = {
    DISPONIBLE: {
        nombre: 'Disponible',
        color: '#16a34a'
    },
    ALQUILADO: {
        nombre: 'Alquilado',
        color: '#2563eb'
    },
    EN_MANTENIMIENTO: {
        nombre: 'En mantenimiento',
        color: '#d97706'
    }
};

const campo = {
    padding: '12px',
    border: '1px solid var(--light-gray)',
    borderRadius: '6px',
    backgroundColor: 'var(--bg-color)',
    color: 'var(--color-dark)',
    boxSizing: 'border-box'
};

const tarjeta = {
    padding: '18px',
    border: '1px solid var(--light-gray)',
    borderRadius: '8px',
    backgroundColor: 'var(--card-bg)'
};

const celda = {
    padding: '12px',
    textAlign: 'left',
    borderBottom: '1px solid var(--light-gray)'
};

export default function GestionDrones({ puedeEditar = false }) {
    const [drones, setDrones] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [busqueda, setBusqueda] = useState('');
    const [filtro, setFiltro] = useState('');
    const [recarga, setRecarga] = useState(0);

    const [seleccionado, setSeleccionado] = useState(null);
    const [nuevoEstado, setNuevoEstado] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errorModal, setErrorModal] = useState('');

    useEffect(() => {
        let vigente = true;

        setCargando(true);
        setError('');

        getDrones()
            .then(datos => {
                if (!vigente) return;

                const registros = Array.isArray(datos)
                    ? datos
                    : datos?.results;

                if (!Array.isArray(registros)) {
                    throw new Error('Respuesta no reconocida.');
                }

                setDrones(registros);
            })
            .catch(() => {
                if (vigente) {
                    setError('No fue posible consultar los drones.');
                }
            })
            .finally(() => {
                if (vigente) setCargando(false);
            });

        return () => {
            vigente = false;
        };
    }, [recarga]);

    const filtrados = drones.filter(dron => {
        if (filtro && dron.estado !== filtro) return false;

        const texto = [
            dron.id,
            dron.modelo,
            dron.tipo_producto
        ].join(' ').toLowerCase();

        return texto.includes(busqueda.trim().toLowerCase());
    });

    function abrirModal(dron) {
        if (!puedeEditar) return;
        setMensaje('');
        setErrorModal('');
        setSeleccionado(dron);
        setNuevoEstado(dron.estado);
    }

    async function guardar(e) {
        e.preventDefault();
        if (!puedeEditar) return;

        if (
            guardando ||
            !seleccionado ||
            !estados[nuevoEstado] ||
            nuevoEstado === seleccionado.estado
        ) return;

        setGuardando(true);
        setErrorModal('');

        try {
            await actualizarEstadoDron(
                seleccionado.id,
                nuevoEstado
            );

            setSeleccionado(null);
            setMensaje('Estado actualizado correctamente.');
            setRecarga(n => n + 1);

        } catch (err) {
            const datos = err.response?.data;

            setErrorModal(
                typeof datos === 'string'
                    ? datos
                    : datos
                        ? Object.values(datos).flat().join(' ')
                        : 'No fue posible actualizar el estado.'
            );
        } finally {
            setGuardando(false);
        }
    }

    return (
        <div style={{ marginTop: '24px' }}>
            <h2>Control de drones</h2>

            <p style={{ color: 'var(--text-light)' }}>
                Consulta y actualiza el estado individual
                de los drones registrados.
            </p>

            <div style={{
                display: 'grid',
                gridTemplateColumns:
                    'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
                marginBottom: '24px'
            }}>
                <div style={tarjeta}>
                    <p>Drones registrados</p>
                    <h2>{drones.length}</h2>
                </div>

                {Object.entries(estados).map(([codigo, estado]) => (
                    <div key={codigo} style={tarjeta}>
                        <p>{estado.nombre}</p>
                        <h2 style={{ color: estado.color }}>
                            {drones.filter(d => d.estado === codigo).length}
                        </h2>
                    </div>
                ))}
            </div>

            <div style={{
                display: 'flex',
                gap: '12px',
                flexWrap: 'wrap',
                marginBottom: '20px'
            }}>
                <input
                    style={{ ...campo, flex: 1 }}
                    placeholder="Buscar modelo o identificador"
                    value={busqueda}
                    onChange={e => setBusqueda(e.target.value)}
                />

                <select
                    style={campo}
                    value={filtro}
                    onChange={e => setFiltro(e.target.value)}
                >
                    <option value="">Todos los estados</option>

                    {Object.entries(estados).map(([codigo, estado]) => (
                        <option key={codigo} value={codigo}>
                            {estado.nombre}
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

            {mensaje && (
                <p role="status" style={{ color: '#04bfa6' }}>
                    {mensaje}
                </p>
            )}

            {cargando ? (
                <p>Cargando drones...</p>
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
                                    'ID', 'Modelo', 'Tipo de producto',
                                    'Estado', ...(puedeEditar ? ['Acciones'] : [])
                                ].map(t => (
                                    <th key={t} style={celda}>{t}</th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {filtrados.map(dron => (
                                <tr key={dron.id}>
                                    <td style={celda}>#{dron.id}</td>
                                    <td style={celda}>{dron.modelo}</td>
                                    <td style={celda}>
                                        {dron.tipo_producto}
                                    </td>
                                    <td style={celda}>
                                        <strong style={{
                                            color: estados[dron.estado]?.color
                                        }}>
                                            {estados[dron.estado]?.nombre ||
                                                dron.estado}
                                        </strong>
                                    </td>
                                    {puedeEditar && (
                                    <td style={celda}>
                                        {puedeEditar && (<Button
                                            variant="outline-dark"
                                            size="sm"
                                            onClick={() => abrirModal(dron)}
                                        >
                                            Cambiar estado
                                        </Button>)}
                                    </td>
                                    )}
                                </tr>
                            ))}

                            {filtrados.length === 0 && (
                                <tr>
                                    <td colSpan={puedeEditar ? 5 : 4} style={{
                                        ...celda,
                                        textAlign: 'center'
                                    }}>
                                        No hay drones para mostrar.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            {seleccionado && puedeEditar && (
                <Modal
                    isOpen={true}
                    title="Cambiar estado del dron"
                    onClose={() => !guardando && setSeleccionado(null)}
                >
                    <form onSubmit={guardar} style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '18px'
                    }}>
                        <div style={tarjeta}>
                            <strong>{seleccionado.modelo}</strong>
                            <p>Identificador: #{seleccionado.id}</p>
                            <p>
                                Estado actual: {
                                    estados[seleccionado.estado]?.nombre
                                }
                            </p>
                        </div>

                        <label>
                            Nuevo estado *
                            <select
                                style={{ ...campo, width: '100%' }}
                                value={nuevoEstado}
                                onChange={e => setNuevoEstado(e.target.value)}
                                disabled={guardando}
                                required
                            >
                                {Object.entries(estados).map(([codigo, estado]) => (
                                    <option key={codigo} value={codigo}>
                                        {estado.nombre}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <small>
                            Este cambio no modifica las cantidades
                            de inventario ni genera una orden de
                            alquiler o mantenimiento.
                        </small>

                        {errorModal && (
                            <p role="alert" style={{ color: '#dc2626' }}>
                                {errorModal}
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
                                disabled={guardando}
                                onClick={() => setSeleccionado(null)}
                            >
                                Cancelar
                            </Button>

                            <Button
                                type="submit"
                                variant="primary"
                                disabled={
                                    guardando ||
                                    nuevoEstado === seleccionado.estado
                                }
                            >
                                {guardando
                                    ? 'Guardando...'
                                    : 'Confirmar cambio'}
                            </Button>
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}
