import { useEffect, useState } from 'react';
import { Modal, Button } from '../ui';
import { listarRoles } from '../../api/rolesService';
import { consultarRolesUsuario, asignarRolesUsuario } from '../../api/usuariosService';

const PERFILES_REQUERIDOS = { Cliente: 'cliente', Tecnico: 'tecnico', Piloto: 'piloto', Vendedor: 'vendedor' };

export default function AsignacionRolesModal({ usuario, onClose, onActualizado }) {
    const [roles, setRoles] = useState([]);
    const [seleccionados, setSeleccionados] = useState([]);
    const [originales, setOriginales] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();

        async function cargar() {
            try {
                const [respuesta, asignados] = await Promise.all([
                    listarRoles({ ordering: 'name' }, controller.signal),
                    consultarRolesUsuario(usuario.id)
                ]);

                if (controller.signal.aborted) return;
                const disponibles = Array.isArray(respuesta) ? respuesta : respuesta.results;
                
                const catalogo = new Map(disponibles.map(rol => [rol.id, rol]));
                asignados.roles.forEach(rol => { if (!catalogo.has(rol.id)) catalogo.set(rol.id, rol); });

                const ids = asignados.roles.map(rol => rol.id);
                setRoles([...catalogo.values()]);
                setOriginales(ids);
                setSeleccionados(ids);
            } catch {
                if (!controller.signal.aborted) setError('Error al cargar los roles.');
            } finally {
                if (!controller.signal.aborted) setCargando(false);
            }
        }
        
        cargar();
        return () => controller.abort();
    }, [usuario.id]);

    const motivoBloqueo = (rol) => {
        if (rol.nombre === 'Administrador') return 'Rol administrativo protegido.';
        const perfil = PERFILES_REQUERIDOS[rol.nombre];
        if (perfil && !originales.includes(rol.id) && !usuario.perfiles?.includes(perfil)) return 'Requiere el perfil correspondiente.';
        return '';
    };

    const alternarRol = (rol) => {
        if (guardando || motivoBloqueo(rol)) return;
        setSeleccionados(actual => actual.includes(rol.id) ? actual.filter(id => id !== rol.id) : [...actual, rol.id]);
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (guardando) return;
        if (usuario.estado_cuenta === 'A' && seleccionados.length === 0) {
            setError('Un usuario activo debe conservar al menos un rol.');
            return;
        }

        setGuardando(true);
        setError('');
        try {
            const actualizado = await asignarRolesUsuario(usuario.id, [...new Set(seleccionados)]);
            onActualizado(actualizado);
        } catch {
            setError('No se pudieron guardar los roles.');
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Modal isOpen={true} onClose={guardando ? undefined : onClose} title="Asignar roles">
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div>
                    <h3 style={{ margin: '0 0 4px 0' }}>{usuario.nombre_completo}</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)', fontSize: '14px' }}>Selecciona los roles asignados.</p>
                </div>

                {error && <p style={{ color: 'var(--color-danger)', margin: 0, fontWeight: 'bold' }}>{error}</p>}
                {cargando && <p style={{ margin: 0 }}>Cargando roles...</p>}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
                    {roles.map(rol => {
                        const motivo = motivoBloqueo(rol);
                        return (
                            <label key={rol.id} style={{
                                display: 'flex', alignItems: 'center', gap: '12px', padding: '12px',
                                border: '1px solid var(--light-gray)', borderRadius: '8px',
                                backgroundColor: seleccionados.includes(rol.id) ? 'rgba(4, 201, 166, 0.1)' : 'var(--white)',
                                opacity: motivo ? 0.6 : 1, cursor: motivo ? 'not-allowed' : 'pointer'
                            }}>
                                <input 
                                    type="checkbox" 
                                    checked={seleccionados.includes(rol.id)} 
                                    disabled={guardando || Boolean(motivo)} 
                                    onChange={() => alternarRol(rol)} 
                                    style={{ width: '18px', height: '18px', cursor: motivo ? 'not-allowed' : 'pointer' }}
                                />
                                <div>
                                    <strong style={{ fontSize: '14px' }}>{rol.nombre}</strong>
                                    {motivo && <span style={{ display: 'block', fontSize: '11px', color: 'var(--color-danger)' }}>{motivo}</span>}
                                </div>
                            </label>
                        );
                    })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '10px' }}>
                    <Button type="button" variant="outline-dark" onClick={onClose} disabled={guardando} style={{ padding: '12px 24px' }}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="primary" disabled={guardando || cargando} style={{ padding: '12px 24px' }}>
                        {guardando ? 'Guardando...' : 'Guardar Roles'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}