import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { editarUsuario } from '../../api/usuariosService';

const REGEX_NOMBRE = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,50}$/;
const REGEX_TEL = /^[0-9-]{8,20}$/;
const REGEX_CODIGO = /^[a-zA-Z0-9-]{3,20}$/;

export default function FormularioEdicionUsuario({ usuario, onClose, onActualizado }) {
    const [datos, setDatos] = useState({
        first_name: usuario.first_name || '',
        last_name: usuario.last_name || '',
        telefono: usuario.telefono || '',
        fecha_nacimiento: usuario.fecha_nacimiento || ''
    });

    const [laborales, setLaborales] = useState(usuario.perfil_empleado ? { ...usuario.perfil_empleado } : null);
    const [errores, setErrores] = useState({});
    const [guardando, setGuardando] = useState(false);

    const cambiar = (e) => {
        const { name, value } = e.target;
        setDatos(actual => ({ ...actual, [name]: value }));
        if (errores[name]) setErrores(actual => ({ ...actual, [name]: undefined }));
    };

    const cambiarLaborales = (e) => {
        const { name, value } = e.target;
        setLaborales(actual => ({ ...actual, [name]: value }));
        if (errores[`perfil_${name}`]) setErrores(actual => ({ ...actual, [`perfil_${name}`]: undefined }));
    };

    const validar = (e, esLaboral = false) => {
        const { name, value } = e.target;
        let error = null;

        if (esLaboral) {
            if (name === 'codigo_empleado' && !REGEX_CODIGO.test(value)) error = 'Formato inválido (3-20 caracteres).';
            if (!value.trim() && name !== 'codigo_empleado') error = 'Este campo es obligatorio.';
        } else {
            if ((name === 'first_name' || name === 'last_name') && !REGEX_NOMBRE.test(value)) error = 'Solo letras (2-50 caracteres).';
            if (name === 'telefono' && value && !REGEX_TEL.test(value)) error = 'Formato de teléfono inválido.';
        }

        setErrores(actual => ({ ...actual, [esLaboral ? `perfil_${name}` : name]: error }));
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (guardando) return;

        setGuardando(true);
        setErrores({});

        try {
            const payload = { ...datos, fecha_nacimiento: datos.fecha_nacimiento || null };
            if (laborales) payload.perfil_empleado = laborales;
            
            const actualizado = await editarUsuario(usuario.id, payload);
            onActualizado(actualizado);
        } catch (error) {
            setErrores(error.response?.data || { detail: 'No fue posible guardar.' });
        } finally {
            setGuardando(false);
        }
    };

    const estiloGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' };

    return (
        <Modal isOpen={true} onClose={guardando ? undefined : onClose} title="Editar usuario">
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--light-gray)', paddingBottom: '10px' }}>
                    <h3 style={{ margin: 0 }}>Información personal</h3>
                    <span style={{ fontSize: '13px', color: 'var(--text-light)' }}>#{usuario.id} - {usuario.email}</span>
                </div>

                <div style={estiloGrid}>
                    <div>
                        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Nombres *</label>
                        <Input name="first_name" value={datos.first_name} onChange={cambiar} onBlur={e => validar(e, false)} error={errores.first_name} />
                    </div>
                    <div>
                        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Apellidos *</label>
                        <Input name="last_name" value={datos.last_name} onChange={cambiar} onBlur={e => validar(e, false)} error={errores.last_name} />
                    </div>
                    <div>
                        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Teléfono</label>
                        <Input type="tel" name="telefono" value={datos.telefono} onChange={cambiar} onBlur={e => validar(e, false)} error={errores.telefono} />
                    </div>
                    <div>
                        <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Fecha Nacimiento</label>
                        <Input type="date" name="fecha_nacimiento" value={datos.fecha_nacimiento} onChange={cambiar} />
                    </div>
                </div>

                {laborales && (
                    <>
                        <h3 style={{ margin: '10px 0 0 0', borderBottom: '1px solid var(--light-gray)', paddingBottom: '10px' }}>Información laboral</h3>
                        <div style={estiloGrid}>
                            <div>
                                <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Código Empleado *</label>
                                <Input name="codigo_empleado" value={laborales.codigo_empleado} onChange={cambiarLaborales} onBlur={e => validar(e, true)} error={errores.perfil_codigo_empleado} />
                            </div>
                            <div>
                                <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Cargo *</label>
                                <Input name="cargo" value={laborales.cargo} onChange={cambiarLaborales} onBlur={e => validar(e, true)} error={errores.perfil_cargo} />
                            </div>
                            <div>
                                <label style={{ fontSize: '14px', fontWeight: 'bold' }}>Fecha Ingreso *</label>
                                <Input type="date" name="fecha_ingreso" value={laborales.fecha_ingreso} onChange={cambiarLaborales} onBlur={e => validar(e, true)} error={errores.perfil_fecha_ingreso} />
                            </div>
                        </div>
                    </>
                )}

                {errores.detail && <p style={{ color: 'var(--color-danger)' }}>{errores.detail}</p>}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '20px' }}>
                    <Button type="button" variant="outline-dark" onClick={onClose} disabled={guardando} style={{ padding: '12px 30px', fontSize: '15px' }}>Cancelar</Button>
                    <Button type="submit" variant="primary" disabled={guardando} style={{ padding: '12px 30px', fontSize: '15px' }}>
                        {guardando ? 'Guardando...' : 'Guardar cambios'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}