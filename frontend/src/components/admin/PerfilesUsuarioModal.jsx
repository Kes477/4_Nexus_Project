import { useEffect, useState } from 'react';
import { Button, Modal, Input } from '../ui';
import { consultarPerfilEspecializado, guardarPerfilEspecializado } from '../../api/usuariosService';

const REGEX_LICENCIA = /^[A-Z0-9-]{5,50}$/i;

export default function PerfilesUsuarioModal({ usuario, onClose, onActualizado }) {
    const [tipo, setTipo] = useState('tecnico');
    const [formulario, setFormulario] = useState({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState('');
    const [erroresInputs, setErroresInputs] = useState({});

    const puedeGuardar = !usuario.is_superuser && !usuario.is_staff && !usuario.roles?.includes('Administrador') && usuario.estado_cuenta !== 'A' && usuario.perfiles?.includes('empleado');

    useEffect(() => {
        let vigente = true;
        async function cargar() {
            setCargando(true); setError(''); setErroresInputs({});
            const inicial = tipo === 'tecnico' 
                ? { especialidad_tecnica: '', certificacion_fabricante: '', disponible: true }
                : { numero_licencia_aeronautica: '', horas_vuelo_acumuladas: 0, tipo_certificacion: '', disponible: true };
            
            setFormulario(inicial);

            try {
                const datos = await consultarPerfilEspecializado(usuario.id, tipo);
                if (!vigente) return;
                setFormulario(Object.fromEntries(Object.keys(inicial).map(k => [k, datos[k] ?? inicial[k]])));
            } catch (err) {
                if (err.response?.status !== 404) setError('Error al consultar el perfil.');
            } finally {
                if (vigente) setCargando(false);
            }
        }
        cargar();
        return () => { vigente = false; };
    }, [usuario.id, tipo]);

    const validar = (e) => {
        const { name, value } = e.target;
        let err = null;
        if (name === 'numero_licencia_aeronautica' && !REGEX_LICENCIA.test(value)) err = 'Formato inválido (5-50 letras/números).';
        if (name === 'especialidad_tecnica' && !value.trim()) err = 'La especialidad es obligatoria.';
        setErroresInputs(prev => ({ ...prev, [name]: err }));
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (guardando || !puedeGuardar) return;
        setGuardando(true); setError('');
        try {
            await guardarPerfilEspecializado(usuario.id, tipo, formulario);
            onActualizado();
        } catch (err) {
            setError(err.response?.data?.detail || 'Error al guardar el perfil.');
        } finally {
            setGuardando(false);
        }
    };

    return (
        <Modal isOpen={true} onClose={guardando ? undefined : onClose} title="Gestionar perfiles">
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <div>
                    <h3 style={{ margin: '0 0 4px 0' }}>{usuario.nombre_completo}</h3>
                    <p style={{ margin: 0, color: 'var(--text-light)', fontSize: '14px' }}>
                        Perfiles: {usuario.perfiles?.join(', ') || 'Ninguno'}
                    </p>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                    <Button type="button" variant={tipo === 'tecnico' ? 'primary' : 'outline-dark'} onClick={() => setTipo('tecnico')} style={{ flex: 1 }}>Técnico</Button>
                    <Button type="button" variant={tipo === 'piloto' ? 'primary' : 'outline-dark'} onClick={() => setTipo('piloto')} style={{ flex: 1 }}>Piloto</Button>
                </div>

                {!puedeGuardar && (
                    <p style={{ margin: 0, padding: '12px', backgroundColor: '#fee2e2', color: '#dc2626', borderRadius: '6px', fontSize: '14px' }}>
                        La cuenta debe estar inactiva y tener perfil de empleado para editar.
                    </p>
                )}
                
                {error && <p style={{ margin: 0, color: 'var(--color-danger)', fontWeight: 'bold' }}>{error}</p>}

                {cargando ? (
                    <p style={{ margin: 0 }}>Cargando datos del perfil...</p>
                ) : (
                    <>
                        {tipo === 'tecnico' ? (
                            <>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                                    Especialidad Técnica *
                                    <Input name="especialidad_tecnica" value={formulario.especialidad_tecnica} onChange={e => setFormulario({...formulario, especialidad_tecnica: e.target.value})} onBlur={validar} error={erroresInputs.especialidad_tecnica} disabled={!puedeGuardar || guardando} />
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                                    Certificación Fabricante
                                    <Input name="certificacion_fabricante" value={formulario.certificacion_fabricante} onChange={e => setFormulario({...formulario, certificacion_fabricante: e.target.value})} disabled={!puedeGuardar || guardando} />
                                </label>
                            </>
                        ) : (
                            <>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                                    Número de Licencia *
                                    <Input name="numero_licencia_aeronautica" value={formulario.numero_licencia_aeronautica} onChange={e => setFormulario({...formulario, numero_licencia_aeronautica: e.target.value})} onBlur={validar} error={erroresInputs.numero_licencia_aeronautica} disabled={!puedeGuardar || guardando} />
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                                    Horas de Vuelo
                                    <Input type="number" name="horas_vuelo_acumuladas" value={formulario.horas_vuelo_acumuladas} onChange={e => setFormulario({...formulario, horas_vuelo_acumuladas: e.target.value})} disabled={!puedeGuardar || guardando} />
                                </label>
                                <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '14px', fontWeight: 'bold' }}>
                                    Tipo Certificación
                                    <Input name="tipo_certificacion" value={formulario.tipo_certificacion} onChange={e => setFormulario({...formulario, tipo_certificacion: e.target.value})} disabled={!puedeGuardar || guardando} />
                                </label>
                            </>
                        )}
                    </>
                )}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '10px' }}>
                    <Button type="button" variant="outline-dark" onClick={onClose} disabled={guardando} style={{ padding: '12px 24px' }}>
                        Cerrar
                    </Button>
                    {puedeGuardar && (
                        <Button type="submit" variant="primary" disabled={guardando || cargando} style={{ padding: '12px 24px' }}>
                            {guardando ? 'Guardando...' : 'Guardar Perfil'}
                        </Button>
                    )}
                </div>
            </form>
        </Modal>
    );
}