import { useState } from 'react';
import { Modal, Button, Input } from '../ui';
import { registrarEmpleado } from '../../api/usuariosService';

const DATOS_INICIALES = {
    first_name: '', last_name: '', no_identificacion: '', telefono: '',
    email: '', fecha_nacimiento: '', codigo_empleado: '', cargo: '', fecha_ingreso: ''
};

// Expresiones Regulares
const REGEX_NOMBRE = /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]{2,50}$/;
const REGEX_ID = /^[0-9]{13}$/;
const REGEX_TEL = /^[0-9-]{8,20}$/;
const REGEX_CODIGO = /^[a-zA-Z0-9-]{3,20}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function FormularioEmpleado({ onClose, onRegistrado }) {
    const [datos, setDatos] = useState(DATOS_INICIALES);
    const [errores, setErrores] = useState({});
    const [guardando, setGuardando] = useState(false);

    const cambiar = (e) => {
        const { name, value } = e.target;
        setDatos(actual => ({ ...actual, [name]: value }));
        if (errores[name]) setErrores(actual => ({ ...actual, [name]: undefined }));
    };

    const validarCampo = (e) => {
        const { name, value } = e.target;
        let error = null;

        if (!value.trim() && ['first_name', 'last_name', 'no_identificacion', 'email', 'codigo_empleado', 'cargo', 'fecha_ingreso'].includes(name)) {
            error = 'Este campo es obligatorio.';
        } else if (name === 'first_name' || name === 'last_name') {
            if (!REGEX_NOMBRE.test(value)) error = 'Solo letras (2-50).';
        } else if (name === 'no_identificacion') {
            if (!REGEX_ID.test(value)) error = 'Debe tener 13 dígitos.';
        } else if (name === 'telefono') {
            if (value && !REGEX_TEL.test(value)) error = 'Formato inválido.';
        } else if (name === 'email') {
            if (!REGEX_EMAIL.test(value)) error = 'Correo inválido (ej: correo@dominio.com).';
        } else if (name === 'codigo_empleado') {
            if (!REGEX_CODIGO.test(value)) error = 'Solo letras/números (3-20).';
        }

        setErrores(actual => ({ ...actual, [name]: error }));
    };

    const guardar = async (e) => {
        e.preventDefault();
        if (guardando) return;

        const nuevosErrores = {};
        if (!REGEX_NOMBRE.test(datos.first_name)) nuevosErrores.first_name = 'Nombre inválido.';
        if (!REGEX_ID.test(datos.no_identificacion)) nuevosErrores.no_identificacion = 'Identificación inválida.';
        if (!REGEX_EMAIL.test(datos.email)) nuevosErrores.email = 'Correo inválido.';
        
        if (Object.keys(nuevosErrores).length > 0) {
            setErrores(nuevosErrores);
            return;
        }

        setGuardando(true);
        setErrores({});

        try {
            const payload = { ...datos, fecha_nacimiento: datos.fecha_nacimiento || null };
            const empleado = await registrarEmpleado(payload);
            onRegistrado(empleado);
        } catch (error) {
            setErrores(error.response?.data || { detail: 'Error al registrar.' });
        } finally {
            setGuardando(false);
        }
    };

    // Aumentamos el minmax a 220px para que los inputs sean anchos
    const estiloGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' };
    const estiloLabel = { display: 'block', fontSize: '13px', fontWeight: 'bold', marginBottom: '6px' };

    return (
        // Le pasamos maxWidth="800px" al Modal para que ensanche el formulario
        <Modal isOpen={true} onClose={guardando ? undefined : onClose} title="Registrar empleado" maxWidth="800px">
            <form onSubmit={guardar} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                
                <h3 style={{ margin: 0, fontSize: '16px', color: 'var(--color-dark)' }}>Información personal</h3>
                
                <div style={estiloGrid}>
                    <div>
                        <label style={estiloLabel}>Nombres *</label>
                        <Input name="first_name" value={datos.first_name} onChange={cambiar} onBlur={validarCampo} error={errores.first_name} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Apellidos *</label>
                        <Input name="last_name" value={datos.last_name} onChange={cambiar} onBlur={validarCampo} error={errores.last_name} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Identificación *</label>
                        <Input name="no_identificacion" value={datos.no_identificacion} onChange={cambiar} onBlur={validarCampo} error={errores.no_identificacion} placeholder="13 dígitos" />
                    </div>
                    <div>
                        <label style={estiloLabel}>Teléfono</label>
                        <Input type="tel" name="telefono" value={datos.telefono} onChange={cambiar} onBlur={validarCampo} error={errores.telefono} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Correo *</label>
                        <Input type="email" name="email" value={datos.email} onChange={cambiar} onBlur={validarCampo} error={errores.email} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Fecha Nacimiento</label>
                        <Input type="date" name="fecha_nacimiento" value={datos.fecha_nacimiento} onChange={cambiar} />
                    </div>
                </div>

                <h3 style={{ margin: '5px 0 0 0', fontSize: '16px', color: 'var(--color-dark)' }}>Información laboral</h3>

                <div style={estiloGrid}>
                    <div>
                        <label style={estiloLabel}>Código Empleado *</label>
                        <Input name="codigo_empleado" value={datos.codigo_empleado} onChange={cambiar} onBlur={validarCampo} error={errores.codigo_empleado} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Cargo *</label>
                        <Input name="cargo" value={datos.cargo} onChange={cambiar} onBlur={validarCampo} error={errores.cargo} />
                    </div>
                    <div>
                        <label style={estiloLabel}>Fecha Ingreso *</label>
                        <Input type="date" name="fecha_ingreso" value={datos.fecha_ingreso} onChange={cambiar} onBlur={validarCampo} error={errores.fecha_ingreso} />
                    </div>
                </div>

                {errores.detail && <p style={{ color: 'var(--color-danger)', margin: 0, fontSize: '13px' }}>{errores.detail}</p>}

                <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '10px' }}>
                    <Button type="button" variant="outline-dark" onClick={onClose} disabled={guardando} style={{ padding: '12px 30px' }}>
                        Cancelar
                    </Button>
                    <Button type="submit" variant="primary" disabled={guardando} style={{ padding: '12px 30px' }}>
                        {guardando ? 'Registrando...' : 'Registrar Empleado'}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}