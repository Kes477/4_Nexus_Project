import { useEffect, useState } from 'react';
import { Button, Modal } from '../ui';
import { consultarPermisosUsuario } from '../../api/usuariosService';
import { obtenerEtiquetaPermiso } from '../../config/permisos';

const estiloTarjeta = {
    flex: 1,
    padding: '16px',
    backgroundColor: 'var(--bg-color)',
    borderRadius: '8px',
    textAlign: 'center'
};

export default function PermisosUsuarioModal({ usuario, onClose }) {
    const [datos, setDatos] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let vigente = true;
        consultarPermisosUsuario(usuario.id)
            .then(res => { if (vigente) setDatos(res); })
            .catch(() => { if (vigente) setError('Error al consultar permisos.'); })
            .finally(() => { if (vigente) setCargando(false); });
        return () => { vigente = false; };
    }, [usuario.id]);

    const renderLista = (lista) => {
        if (!lista || lista.length === 0) return <p style={{ color: 'var(--text-light)', margin: 0 }}>Ninguno</p>;
        return (
            <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: 'var(--text-light)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {lista.map(p => <li key={p}>{obtenerEtiquetaPermiso(p)}</li>)}
            </ul>
        );
    };

    return (
        <Modal isOpen={true} onClose={onClose} title="Permisos del usuario">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                <div>
                    <h3 style={{ margin: '0 0 4px 0' }}>{usuario.nombre_completo}</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)', fontSize: '14px' }}>{usuario.email}</p>
                </div>

                {cargando && <p style={{ margin: 0 }}>Consultando permisos...</p>}
                {error && <p style={{ margin: 0, color: 'var(--color-danger)' }}>{error}</p>}

                {datos && (
                    <>
                        <div style={{ display: 'flex', gap: '20px' }}>
                            <div style={estiloTarjeta}>
                                <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 'bold' }}>ROLES</span>
                                <h2 style={{ margin: 0, fontSize: '24px', color: 'var(--color-primary)' }}>{datos.cantidad_roles}</h2>
                            </div>
                            <div style={estiloTarjeta}>
                                <span style={{ fontSize: '12px', color: 'var(--text-light)', fontWeight: 'bold' }}>PERMISOS TOTALES</span>
                                <h2 style={{ margin: 0, fontSize: '24px', color: 'var(--color-primary)' }}>{datos.cantidad_permisos_efectivos}</h2>
                            </div>
                        </div>

                        <div>
                            <h4 style={{ borderBottom: '1px solid var(--light-gray)', paddingBottom: '5px', margin: '0 0 10px 0' }}>Permisos efectivos</h4>
                            {renderLista(datos.permisos_efectivos)}
                        </div>

                        <div>
                            <h4 style={{ borderBottom: '1px solid var(--light-gray)', paddingBottom: '5px', margin: '0 0 10px 0' }}>Permisos heredados de roles</h4>
                            {renderLista(datos.permisos_heredados)}
                        </div>
                    </>
                )}

                <Button 
                    variant="outline-dark" 
                    onClick={onClose} 
                    style={{ padding: '12px 30px', margin: '10px auto 0 auto', display: 'block' }}
                >
                    Cerrar
                </Button>
            </div>
        </Modal>
    );
}