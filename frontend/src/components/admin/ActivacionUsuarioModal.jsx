import { useState } from 'react';
import { Button, Modal } from '../ui';
import { generarActivacion } from '../../api/usuariosService';

export default function ActivacionUsuarioModal({ usuario, onClose }) {
    const [enlace, setEnlace] = useState('');
    const [cargando, setCargando] = useState(false);
    const [copiado, setCopiado] = useState(false);
    const [error, setError] = useState('');

    const generar = async () => {
        if (cargando) return;
        setCargando(true); setError(''); setCopiado(false); setEnlace('');

        try {
            const datos = await generarActivacion(usuario.id);
            const parametros = new URLSearchParams({ uid: datos.uid, token: datos.token });
            setEnlace(`${window.location.origin}/activar-cuenta#${parametros.toString()}`);
        } catch (err) {
            setError(err.response?.data?.detail || 'No se pudo generar el enlace.');
        } finally {
            setCargando(false);
        }
    };

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(enlace);
            setCopiado(true);
        } catch {
            setError('No se pudo copiar. Selecciona el texto manualmente.');
        }
    };

    return (
        <Modal isOpen={true} onClose={cargando ? undefined : onClose} title="Activación de cuenta">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div>
                    <h3 style={{ margin: '0 0 4px 0' }}>{usuario.nombre_completo}</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)', fontSize: '14px' }}>{usuario.email}</p>
                </div>

                <div style={{ padding: '16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px', fontSize: '14px' }}>
                    <p style={{ margin: '0 0 8px 0' }}>El empleado debe establecer su propia contraseña.</p>
                    <p style={{ margin: '0 0 8px 0' }}>Vigencia: <strong>24 horas</strong>.</p>
                    <p style={{ margin: 0 }}>Generar otro enlace invalida el anterior.</p>
                </div>

                {error && <p style={{ color: 'var(--color-danger)', margin: 0, fontWeight: 'bold' }}>{error}</p>}

                {enlace && (
                    <div>
                        <label style={{ display: 'block', fontWeight: 'bold', fontSize: '14px', marginBottom: '8px' }}>
                            Enlace de activación
                        </label>
                        <textarea
                            readOnly 
                            value={enlace} 
                            rows={3} 
                            onFocus={e => e.target.select()}
                            style={{ width: '100%', padding: '12px', border: '1px solid var(--light-gray)', borderRadius: '6px', resize: 'none', backgroundColor: 'var(--bg-color)', fontSize: '14px', boxSizing: 'border-box' }}
                        />
                        <Button 
                            variant={copiado ? "outline-dark" : "primary"} 
                            onClick={copiar} 
                            style={{ width: '100%', marginTop: '10px', padding: '12px' }}
                        >
                            {copiado ? '¡Enlace copiado!' : 'Copiar enlace'}
                        </Button>
                    </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '10px' }}>
                    <Button variant="outline-dark" onClick={onClose} disabled={cargando} style={{ padding: '12px 24px' }}>
                        Cerrar
                    </Button>
                    <Button variant="primary" onClick={generar} disabled={cargando} style={{ padding: '12px 24px' }}>
                        {cargando ? 'Generando...' : enlace ? 'Generar nuevo enlace' : 'Generar enlace'}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}