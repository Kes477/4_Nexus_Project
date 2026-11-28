import { useState } from 'react';
import { Modal, Button, Select } from '../ui';
import { cambiarEstadoUsuario } from '../../api/usuariosService';

const ESTADOS = { A: 'Activo', I: 'Inactivo', S: 'Suspendido', B: 'Bloqueado' };

export default function FormularioEstadoUsuario({ usuario, onClose, onActualizado }) {
    const [estado, setEstado] = useState('');
    const [motivo, setMotivo] = useState('');
    const [guardando, setGuardando] = useState(false);
    const [errores, setErrores] = useState({});

    const estadosDisponibles = Object.entries(ESTADOS)
        .filter(([codigo]) => codigo !== usuario.estado_cuenta)
        .map(([value, label]) => ({ value, label }));

    const formularioValido = estado !== '' && motivo.trim().length >= 5 && motivo.trim().length <= 500;

    const guardar = async (e) => {
        e.preventDefault();
        if (guardando || !formularioValido) return;

        setGuardando(true);
        setErrores({});

        try {
            const actualizado = await cambiarEstadoUsuario(usuario.id, estado, motivo.trim());
            onActualizado(actualizado);
        } catch (error) {
            setErrores(error.response?.data || { detail: 'No fue posible cambiar el estado.' });
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Modal isOpen={true} onClose={guardando ? undefined : onClose} title="Gestionar estado de cuenta">
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div>
                    <h3 style={{ margin: '0 0 4px 0' }}>{usuario.nombre_completo}</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)' }}>{usuario.email}</p>
                </div>

                <p style={{ margin: 0, padding: '12px', backgroundColor: 'var(--bg-color)', borderRadius: '6px' }}>
                    <strong>Estado actual: </strong> 
                    <span style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>
                        {ESTADOS[usuario.estado_cuenta]}
                    </span>
                </p>

                <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>
                        Nuevo estado *
                    </label>
                    <Select 
                        options={[{ value: '', label: 'Seleccionar estado...' }, ...estadosDisponibles]} 
                        value={estado} 
                        onChange={e => setEstado(e.target.value)} 
                        disabled={guardando} 
                    />
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px' }}>
                        Motivo del cambio *
                    </label>
                    <textarea
                        value={motivo}
                        onChange={e => setMotivo(e.target.value)}
                        placeholder="Escriba el motivo..."
                        rows={3}
                        disabled={guardando}
                        style={{ width: '100%', padding: '12px', border: '1px solid var(--light-gray)', borderRadius: '6px', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical' }}
                    />
                    <small style={{ display: 'block', textAlign: 'right', color: 'var(--text-light)' }}>
                        {motivo.length}/500
                    </small>
                </div>

                {errores.detail && (
                    <p style={{ color: 'var(--color-danger)', margin: 0, fontSize: '14px', fontWeight: 'bold' }}>
                        {errores.detail}
                    </p>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '10px' }}>
                    <Button type="button" variant="outline-dark" onClick={onClose} disabled={guardando} style={{ padding: '12px 24px' }}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="primary" disabled={guardando || !formularioValido} style={{ padding: '12px 24px' }}>
                        {guardando ? 'Guardando...' : 'Guardar estado'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}