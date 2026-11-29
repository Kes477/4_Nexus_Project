import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Shield, ChevronLeft, ArrowRight, Check, Eye, EyeOff, Sun, Moon } from 'lucide-react';

import { Input, Button, Alert, IconButton, Checkbox, Modal } from '../components/ui';
import { useSesion } from '../hooks/useSesion';
import { obtenerDestinoInicial } from '../config/paneles';
import { useTheme } from '../context/useTheme';

const REGEX = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    name: /^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s]+$/,
    phone: /^[0-9+\-\s]{8,15}$/,
    identificacion: /^[0-9-]{13,15}$/,
};

const CheckItem = ({ label, isValid }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: isValid ? 'var(--color-success)' : 'var(--text-light)' }}>
        {isValid ? <Check size={12} color="var(--color-success)" /> : <span style={{ fontSize: '10px', lineHeight: '12px', color: 'var(--text-light)', paddingBottom: '2px' }}>•</span>}
        <span style={{ fontSize: '10px' }}>{label}</span>
    </div>
);

const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { iniciarSesion, registrarse } = useSesion();
    const { theme, toggleTheme } = useTheme();
    const isLight = theme === 'light';

    const redirectTo = location.state?.from || '/cliente';
    const loginMessage = location.state?.message;

    const [step, setStep] = useState('login');
    const [regSubStep, setRegSubStep] = useState(1);

    const [recoverSubStep, setRecoverSubStep] = useState(1);
    const [recoverEmail, setRecoverEmail] = useState('');
    const [recoverCode, setRecoverCode] = useState('');
    const [recoverNewPassword, setRecoverNewPassword] = useState('');
    const [recoverConfirmPassword, setRecoverConfirmPassword] = useState('');

    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const [successMsg, setSuccessMsg] = useState(null);
    const [rememberMe, setRememberMe] = useState(false);

    const [termsAccepted, setTermsAccepted] = useState(false);
    const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

    const [mostrarPassword, setMostrarPassword] = useState(false);
    const [mostrarConfirmarPassword, setMostrarConfirmarPassword] = useState(false);

    const [mostrarRecoverPass, setMostrarRecoverPass] = useState(false);
    const [mostrarRecoverConfirm, setMostrarRecoverConfirm] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: '',
        nombres: '',
        apellidos: '',
        telefono: '',
        identificacion: ''
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const passChecks = {
        length: formData.password.length >= 8,
        upper: /[A-Z]/.test(formData.password),
        lower: /[a-z]/.test(formData.password),
        number: /[0-9]/.test(formData.password),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(formData.password)
    };

    const passChecksRecover = {
        length: recoverNewPassword.length >= 8,
        upper: /[A-Z]/.test(recoverNewPassword),
        lower: /[a-z]/.test(recoverNewPassword),
        number: /[0-9]/.test(recoverNewPassword),
        special: /[!@#$%^&*(),.?":{}|<>]/.test(recoverNewPassword)
    };

    const validateField = (field, value) => {
        if (!value && field !== 'telefono') return 'Este campo es obligatorio.';

        switch (field) {
            case 'email':
                if (!REGEX.email.test(value)) return 'Ingresa un correo electrónico válido.';
                break;
            case 'nombres':
            case 'apellidos':
                if (!REGEX.name.test(value)) return 'Solo se permiten letras y espacios.';
                break;
            case 'telefono':
                if (value && !REGEX.phone.test(value)) return 'Ingresa un teléfono válido (8-15 dígitos).';
                break;
            case 'identificacion':
                if (!REGEX.identificacion.test(value)) return 'Ingresa un DNI válido (13 dígitos).';
                break;
            case 'password': {
                const isPassValid = Object.values(passChecks).every(Boolean);
                if (!isPassValid) return 'La contraseña no cumple con los requisitos.';
                break;
            }
            case 'confirmPassword':
                if (value !== formData.password) return 'Las contraseñas no coinciden.';
                break;
            default:
                break;
        }
        return '';
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });

        if (errors[name]) {
            setErrors({ ...errors, [name]: '' });
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched({ ...touched, [name]: true });
        const error = validateField(name, value);
        setErrors({ ...errors, [name]: error });
    };

    const validateStep = (currentStep) => {
        const newErrors = {};
        const fieldsToValidate = currentStep === 1
            ? ['email', 'password', 'confirmPassword']
            : ['nombres', 'apellidos', 'telefono', 'identificacion'];

        fieldsToValidate.forEach(field => {
            const error = validateField(field, formData[field]);
            if (error) newErrors[field] = error;
            setTouched(prev => ({ ...prev, [field]: true }));
        });

        setErrors(prev => ({ ...prev, ...newErrors }));
        return Object.keys(newErrors).length === 0;
    };

    const irAlPanel = (usuario) => {
        const destinoInicial = obtenerDestinoInicial(usuario);
        const destino =
            destinoInicial === '/cliente' &&
            /^\/cliente(?:\/|$)/.test(redirectTo)
                ? redirectTo
                : destinoInicial;
        navigate(destino, {
            replace: true,
            state: location.state?.selectedDrone ? { selectedDrone: location.state.selectedDrone } : undefined,
        });
    };

    const submitLogin = async (e) => {
        if (e) e.preventDefault();
        setErrorMsg(null);

        if (!formData.email || !formData.password) {
            setErrorMsg("Por favor, ingresa tu correo y contraseña.");
            return;
        }

        setIsLoading(true);
        try {
            const usuario = await iniciarSesion(formData.email, formData.password);
            localStorage.setItem('user_email', usuario.email);
            irAlPanel(usuario);
        } catch (error) {
            const respuesta = error.response?.data;
            const codigo = respuesta?.code;

            if (codigo === 'cuenta_bloqueada') {
                setErrorMsg(
                    'Tu cuenta ha sido bloqueada por el administrador. Contacta con soporte.'
                );
            } else if (codigo === 'cuenta_inactiva') {
                setErrorMsg(
                    'Tu cuenta se encuentra inactiva. Contacta con el administrador.'
                );
            } else if (error.response?.status === 401) {
                setErrorMsg(
                    'Correo o contraseña incorrectos.'
                );
            } else if (error.response?.status === 429) {
                setErrorMsg(
                    'Demasiados intentos. Intenta nuevamente más tarde.'
                );
            } else {
                setErrorMsg(
                    'No se pudo iniciar sesión. Intenta de nuevo.'
                );
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleRecoverSubmit = async () => {
        setErrorMsg(null);
        setSuccessMsg(null);

        if (recoverSubStep === 1) {
            if (!REGEX.email.test(recoverEmail)) {
                return setErrorMsg("Ingresa un correo electrónico válido.");
            }

            setIsLoading(true);
            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/password-reset/request/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: recoverEmail })
                });

                const contentType = res.headers.get("content-type");
                if (!contentType || !contentType.includes("application/json")) {
                    throw new Error(`Error del servidor (${res.status}). Verifica la ruta del backend.`);
                }

                const data = await res.json();

                if (!res.ok) throw new Error(data.detail || 'Error al solicitar el código');

                setSuccessMsg(data.detail || 'Código enviado a tu correo.');
                setRecoverSubStep(2);
            } catch (error) {
                setErrorMsg(error.message || 'No se pudo enviar el código. Verifica tu correo.');
            } finally {
                setIsLoading(false);
            }
        } else {
            if (recoverCode.length !== 6) {
                return setErrorMsg("El código debe tener 6 dígitos.");
            }
            if (recoverNewPassword !== recoverConfirmPassword) {
                return setErrorMsg("Las contraseñas no coinciden.");
            }
            if (!Object.values(passChecksRecover).every(Boolean)) {
                return setErrorMsg("La nueva contraseña no cumple con los requisitos de seguridad.");
            }

            setIsLoading(true);
            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/auth/password-reset/confirm/`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: recoverEmail,
                        code: recoverCode,
                        new_password: recoverNewPassword
                    })
                });

                const contentType = res.headers.get("content-type");
                if (!contentType || !contentType.includes("application/json")) {
                    throw new Error(`Error del servidor (${res.status}). Verifica la ruta del backend.`);
                }

                const data = await res.json();

                if (!res.ok) {
                    const firstError = Object.values(data)[0];
                    throw new Error(Array.isArray(firstError) ? firstError[0] : firstError);
                }

                setStep('success');
            } catch (error) {
                setErrorMsg(error.message || 'Código incorrecto o expirado.');
            } finally {
                setIsLoading(false);
            }
        }
    };

    const handleNextStep = async () => {
        setErrorMsg(null);

        if (step === 'register') {
            if (regSubStep === 1) {
                if (validateStep(1)) setRegSubStep(2);
            } else if (regSubStep === 2) {
                if (validateStep(2)) setRegSubStep(3);
            } else {
                if (!termsAccepted) {
                    return setErrorMsg("Debes aceptar los Términos y Condiciones para registrarte.");
                }

                setIsLoading(true);
                try {
                    const usuario = await registrarse({
                        email: formData.email,
                        password: formData.password,
                        first_name: formData.nombres,
                        last_name: formData.apellidos,
                        no_identificacion: formData.identificacion,
                        telefono: formData.telefono,
                    });
                    localStorage.setItem('user_email', usuario.email);
                    irAlPanel(usuario);
                } catch (error) {
                    const errores = error.response?.data;
                    if (!errores) {
                        setErrorMsg('No se pudo conectar con el servidor. Intenta de nuevo.');
                    } else {
                        const primerCampo = Object.keys(errores)[0];
                        setErrorMsg([].concat(errores[primerCampo])[0]);
                    }
                } finally {
                    setIsLoading(false);
                }
            }
        } else if (step === 'recover') {
            handleRecoverSubmit();
        }
    };

    const labelStyle = { fontSize: '11px', fontWeight: '700', color: 'var(--text-light)', marginBottom: '6px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' };

    const toggleEyeStyle = {
        position: 'absolute',
        right: '15px',
        top: '24px',
        transform: 'translateY(-50%)',
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-light)',
        zIndex: 10
    };

    const auroraBackground = isLight
        ? `
            radial-gradient(ellipse 80% 60% at 70% 20%, rgba(4, 201, 166, 0.55), transparent 68%),
            radial-gradient(ellipse 70% 60% at 20% 80%, rgba(4, 201, 166, 0.48), transparent 68%),
            radial-gradient(ellipse 60% 50% at 60% 65%, rgba(45, 210, 246, 0.32), transparent 68%),
            radial-gradient(ellipse 65% 40% at 50% 35%, rgba(44, 54, 94, 0.14), transparent 68%),
            linear-gradient(180deg, #f8fafc 0%, #e4faf5 100%)
          `
        : `
            radial-gradient(ellipse 80% 60% at 70% 20%, rgba(4, 201, 166, 0.36), transparent 68%),
            radial-gradient(ellipse 70% 60% at 20% 80%, rgba(4, 201, 166, 0.28), transparent 68%),
            radial-gradient(ellipse 60% 50% at 60% 65%, rgba(45, 210, 246, 0.18), transparent 68%),
            radial-gradient(ellipse 65% 40% at 50% 60%, rgba(44, 54, 94, 0.45), transparent 68%),
            linear-gradient(180deg, #0f172a 0%, #152536 100%)
          `;

    return (
        <div style={{ position: 'relative', width: '100%', minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', overflow: 'hidden', boxSizing: 'border-box' }}>
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 0,
                    background: auroraBackground,
                }}
            />
            <style>{`.hide-scrollbar::-webkit-scrollbar { display: none; }`}</style>

            <div style={{
                background: 'var(--white)', border: '1px solid var(--light-gray)',
                borderRadius: '16px', overflow: 'hidden',
                display: 'flex', width: '100%', maxWidth: '1000px', height: '580px',
                boxShadow: '0 20px 50px rgba(44, 54, 94, 0.14)', position: 'relative', zIndex: 1
            }}>
                <div style={{ position: 'absolute', top: '16px', left: '16px', zIndex: 50, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Link to="/" style={{ textDecoration: 'none' }} title="Volver al inicio">
                        <IconButton icon="fa-home" customColor="rgba(255, 255, 255, 0.15)" />
                    </Link>
                    <button
                        type="button"
                        onClick={toggleTheme}
                        title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
                        style={{
                            width: '40px',
                            height: '40px',
                            borderRadius: '6px',
                            border: 'none',
                            background: 'rgba(255, 255, 255, 0.15)',
                            color: '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            padding: 0,
                        }}
                    >
                        {isLight ? <Moon size={18} /> : <Sun size={18} />}
                    </button>
                </div>

                <div style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', overflow: 'hidden', background: '#2c365e', padding: '32px 40px' }}>
                    <div style={{ position: 'absolute', top: '-10%', left: '-10%', width: '300px', height: '300px', background: 'radial-gradient(circle, rgba(4, 201, 166, 0.25) 0%, transparent 70%)' }} />
                    <div style={{ position: 'absolute', bottom: '-10%', right: '-10%', width: '400px', height: '400px', background: 'radial-gradient(circle, rgba(4, 201, 166, 0.15) 0%, transparent 70%)' }} />
                    <div style={{ zIndex: 10, marginTop: 'auto', marginBottom: 'auto' }}>

                        <div style={{
                            background: '#04c9a6',
                            padding: '10px 20px',
                            borderRadius: '8px',
                            width: 'fit-content',
                            marginBottom: '24px',
                            boxShadow: '0 4px 15px rgba(4, 201, 166, 0.3)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <img
                                src="https://storage.googleapis.com/cursopractica-imagenes-2026/img-logos/Logo_modo_claro.png"
                                alt="4 Nexus Logo"
                                style={{ height: '40px', objectFit: 'contain' }}
                            />
                        </div>

                        <h1 style={{ color: '#ffffff', fontSize: '30px', fontWeight: '800', lineHeight: '1.2', marginBottom: '16px' }}>
                            Gestión e infraestructura de vuelo autónomo.
                        </h1>
                        <p style={{ color: '#e2e8f0', fontSize: '14px', lineHeight: '1.6', marginBottom: '32px', maxWidth: '90%' }}>
                            Accede a la plataforma central para monitorear tu flota, gestionar servicios y operaciones.
                        </p>
                    </div>
                </div>

                <div style={{ flex: 1.1, display: 'flex', flexDirection: 'column', background: 'var(--white)', overflow: 'hidden' }}>
                    {step !== 'success' && (
                        <div style={{ borderBottom: '1px solid var(--light-gray)', padding: '16px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-color)', shrink: 0 }}>
                            <div>
                                <h2 style={{ margin: 0, fontSize: '18px', color: 'var(--color-dark)', fontWeight: '900' }}>
                                    {step === 'login' ? 'Iniciar Sesión' : step === 'register' ? 'Crear una Cuenta' : 'Recuperar Acceso'}
                                </h2>
                            </div>
                            {(step === 'login' || step === 'register') && (
                                <div style={{ display: 'flex', background: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '8px', padding: '4px' }}>
                                    <button onClick={() => { setStep('login'); setErrorMsg(null); }} style={{ padding: '6px 20px', fontSize: '12px', fontWeight: 'bold', borderRadius: '6px', border: 'none', cursor: 'pointer', background: step === 'login' ? 'var(--color-primary)' : 'transparent', color: step === 'login' ? 'var(--white)' : 'var(--text-light)' }}>Ingresar</button>
                                    <button onClick={() => { setStep('register'); setRegSubStep(1); setErrorMsg(null); }} style={{ padding: '6px 20px', fontSize: '12px', fontWeight: 'bold', borderRadius: '6px', border: 'none', cursor: 'pointer', background: step === 'register' ? 'var(--color-primary)' : 'transparent', color: step === 'register' ? 'var(--white)' : 'var(--text-light)' }}>Registrar</button>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="hide-scrollbar" style={{ padding: '24px 32px', flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', overflowY: 'auto' }}>
                        {loginMessage && step === 'login' && !errorMsg && (
                            <div style={{ width: '100%', maxWidth: '360px', marginBottom: '16px' }} >
                                <Alert type='info' title='Aviso' message={loginMessage} />
                            </div>
                        )}
                        {successMsg && step === 'recover' && !errorMsg && (
                            <div style={{ width: '100%', maxWidth: '360px', marginBottom: '16px' }}>
                                <Alert type="success" title="¡Éxito!" message={successMsg} />
                            </div>
                        )}
                        {errorMsg && (
                            <div style={{ width: '100%', maxWidth: '360px', marginBottom: '16px' }}>
                                <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
                            </div>
                        )}

                        {step === 'login' && (
                            <form onSubmit={submitLogin} style={{ width: '100%', maxWidth: '360px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div>
                                    <label style={labelStyle}>Correo Electrónico</label>
                                    <Input type="email" name="email" icon="fa-envelope" value={formData.email} onChange={handleChange} />
                                </div>
                                <div>
                                    <label style={labelStyle}>Contraseña</label>
                                    <div style={{ position: 'relative' }}>
                                        <Input type={mostrarPassword ? "text" : "password"} name="password" icon="fa-lock" value={formData.password} onChange={handleChange} />
                                        <button type="button" onClick={() => setMostrarPassword(!mostrarPassword)} style={toggleEyeStyle}>
                                            {mostrarPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '2px' }}>
                                    <Checkbox label="Recordarme" checked={rememberMe} onChange={() => setRememberMe(!rememberMe)} />
                                    <button type="button" onClick={() => { setStep('recover'); setErrorMsg(null); setSuccessMsg(null); setRecoverSubStep(1); }} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>¿Olvidaste tu contraseña?</button>
                                </div>
                            </form>
                        )}

                        {step === 'register' && (
                            <div style={{ width: '100%', maxWidth: '360px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--light-gray)', paddingBottom: '12px', marginBottom: '16px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                                        {regSubStep === 1 ? "Credenciales de acceso" : regSubStep === 2 ? "Información personal" : "Verificación Final"}
                                    </span>
                                    <span style={{ fontSize: '10px', color: 'var(--color-primary)', fontWeight: 'bold', background: 'rgba(4, 201, 166, 0.1)', padding: '2px 8px', borderRadius: '20px' }}>Paso {regSubStep} de 3</span>
                                </div>

                                {regSubStep === 1 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                        <div>
                                            <label style={labelStyle}>Correo Electrónico</label>
                                            <Input type="email" name="email" icon="fa-envelope" value={formData.email} onChange={handleChange} onBlur={handleBlur} error={touched.email && errors.email} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Contraseña</label>
                                            <div style={{ position: 'relative' }}>
                                                <Input type={mostrarPassword ? "text" : "password"} name="password" icon="fa-lock" value={formData.password} onChange={handleChange} onBlur={handleBlur} error={touched.password && errors.password} />
                                                <button type="button" onClick={() => setMostrarPassword(!mostrarPassword)} style={toggleEyeStyle}>
                                                    {mostrarPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>

                                            <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                <CheckItem label="8+ caracteres" isValid={passChecks.length} />
                                                <CheckItem label="Mayúscula" isValid={passChecks.upper} />
                                                <CheckItem label="Minúscula" isValid={passChecks.lower} />
                                                <CheckItem label="Número" isValid={passChecks.number} />
                                                <CheckItem label="Símbolo" isValid={passChecks.special} />
                                            </div>
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Confirmar Contraseña</label>
                                            <div style={{ position: 'relative' }}>
                                                <Input type={mostrarConfirmarPassword ? "text" : "password"} name="confirmPassword" icon="fa-lock" value={formData.confirmPassword} onChange={handleChange} onBlur={handleBlur} error={touched.confirmPassword && errors.confirmPassword} />
                                                <button type="button" onClick={() => setMostrarConfirmarPassword(!mostrarConfirmarPassword)} style={toggleEyeStyle}>
                                                    {mostrarConfirmarPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {regSubStep === 2 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                        <div>
                                            <label style={labelStyle}>Nombre</label>
                                            <Input type="text" name="nombres" icon="fa-user" value={formData.nombres} onChange={handleChange} onBlur={handleBlur} error={touched.nombres && errors.nombres} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Apellido</label>
                                            <Input type="text" name="apellidos" icon="fa-user" value={formData.apellidos} onChange={handleChange} onBlur={handleBlur} error={touched.apellidos && errors.apellidos} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Teléfono</label>
                                            <Input type="tel" name="telefono" icon="fa-phone" value={formData.telefono} onChange={handleChange} onBlur={handleBlur} error={touched.telefono && errors.telefono} />
                                        </div>
                                        <div>
                                            <label style={labelStyle}>Identificación (DNI / RTN)</label>
                                            <Input type="text" name="identificacion" icon="fa-id-card" value={formData.identificacion} onChange={handleChange} onBlur={handleBlur} error={touched.identificacion && errors.identificacion} />
                                        </div>
                                    </div>
                                )}

                                {regSubStep === 3 && (
                                    <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '10px 0' }}>
                                        <div style={{ background: 'rgba(4, 201, 166, 0.1)', padding: '12px', borderRadius: '50%', color: 'var(--color-primary)' }}><Shield size={28} /></div>
                                        <div>
                                            <h3 style={{ margin: '0 0 6px 0', fontSize: '15px', color: 'var(--color-dark)' }}>Casi listo</h3>
                                            <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0, maxWidth: '280px', lineHeight: '1.5' }}>
                                                Al hacer clic en "Finalizar Registro", tu cuenta será creada y podrás ingresar inmediatamente al sistema.
                                            </p>
                                        </div>

                                        <div style={{
                                            display: 'flex', alignItems: 'flex-start', gap: '12px', marginTop: '12px', width: '100%', textAlign: 'left', background: 'var(--bg-color)', padding: '16px', borderRadius: '8px', border: '1px solid var(--light-gray)', boxSizing: 'border-box'
                                        }}>
                                            <div style={{ marginTop: '2px' }}>
                                                <Checkbox checked={termsAccepted} onChange={() => setTermsAccepted(!termsAccepted)} />
                                            </div>
                                            <div style={{ flex: 1 }}>
                                                <span style={{ fontSize: '13px', color: 'var(--color-dark)', lineHeight: '1.6', fontWeight: '500', display: 'inline-block' }}>
                                                    He leído y acepto los{' '}
                                                    <button type="button" onClick={(e) => { e.preventDefault(); setIsTermsModalOpen(true); }} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', padding: 0, fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>Términos y Condiciones</button>{' '}y la{' '}
                                                    <button type="button" onClick={(e) => { e.preventDefault(); setIsTermsModalOpen(true); }} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', padding: 0, fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', textDecoration: 'underline' }}>Política de Privacidad</button>.
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 'recover' && (
                            <div style={{ width: '100%', maxWidth: '360px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--light-gray)', paddingBottom: '12px', marginBottom: '16px' }}>
                                    <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                                        {recoverSubStep === 1 ? "Ingresa tu correo" : "Nuevo código y contraseña"}
                                    </span>
                                    <span style={{ fontSize: '10px', color: 'var(--color-primary)', fontWeight: 'bold', background: 'rgba(4, 201, 166, 0.1)', padding: '2px 8px', borderRadius: '20px' }}>Paso {recoverSubStep} de 2</span>
                                </div>

                                {recoverSubStep === 1 && (
                                    <div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '16px', lineHeight: '1.5' }}>
                                            Ingresa el correo asociado a tu cuenta y te enviaremos un código de 6 dígitos para restablecer tu contraseña.
                                        </p>
                                        <label style={labelStyle}>Correo Electrónico</label>
                                        <Input
                                            type="email"
                                            icon="fa-envelope"
                                            value={recoverEmail}
                                            onChange={(e) => setRecoverEmail(e.target.value)}
                                            placeholder="tu@correo.com"
                                        />
                                    </div>
                                )}

                                {recoverSubStep === 2 && (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                        <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0 }}>
                                            Revisa tu correo <strong>{recoverEmail}</strong>. El código expira en 3 minutos.
                                        </p>

                                        <div>
                                            <label style={labelStyle}>Código de Verificación</label>
                                            <Input
                                                type="text"
                                                icon="fa-key"
                                                value={recoverCode}
                                                onChange={(e) => setRecoverCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                                placeholder="123456"
                                                maxLength={6}
                                            />
                                        </div>

                                        <div>
                                            <label style={labelStyle}>Nueva Contraseña</label>
                                            <div style={{ position: 'relative' }}>
                                                <Input type={mostrarRecoverPass ? "text" : "password"} icon="fa-lock" value={recoverNewPassword} onChange={(e) => setRecoverNewPassword(e.target.value)} />
                                                <button type="button" onClick={() => setMostrarRecoverPass(!mostrarRecoverPass)} style={toggleEyeStyle}>
                                                    {mostrarRecoverPass ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                            <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                                <CheckItem label="8+ caracteres" isValid={passChecksRecover.length} />
                                                <CheckItem label="Mayúscula" isValid={passChecksRecover.upper} />
                                                <CheckItem label="Minúscula" isValid={passChecksRecover.lower} />
                                                <CheckItem label="Número" isValid={passChecksRecover.number} />
                                                <CheckItem label="Símbolo" isValid={passChecksRecover.special} />
                                            </div>
                                        </div>

                                        <div>
                                            <label style={labelStyle}>Confirmar Nueva Contraseña</label>
                                            <div style={{ position: 'relative' }}>
                                                <Input type={mostrarRecoverConfirm ? "text" : "password"} icon="fa-lock" value={recoverConfirmPassword} onChange={(e) => setRecoverConfirmPassword(e.target.value)} />
                                                <button type="button" onClick={() => setMostrarRecoverConfirm(!mostrarRecoverConfirm)} style={toggleEyeStyle}>
                                                    {mostrarRecoverConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {step === 'success' && (
                            <div style={{ width: '100%', maxWidth: '360px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                                <div style={{ background: 'rgba(4, 201, 166, 0.1)', padding: '12px', borderRadius: '50%', color: 'var(--color-primary)' }}><Check size={28} /></div>
                                <div>
                                    <h3 style={{ margin: '0 0 6px 0', fontSize: '20px', color: 'var(--color-primary)' }}>¡Contraseña Restablecida!</h3>
                                    <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0 }}>Tu contraseña se ha actualizado correctamente. Ya puedes iniciar sesión con tu nueva clave.</p>
                                </div>
                                <Button variant="primary" size="sm" onClick={() => { setStep('login'); setFormData({ ...formData, email: '', password: '' }); }} style={{ width: '100%', marginTop: '12px', padding: '10px' }}>Ir al inicio de sesión</Button>
                            </div>
                        )}
                    </div>

                    {step !== 'success' && (
                        <div style={{ borderTop: '1px solid var(--light-gray)', padding: '16px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-color)', shrink: 0 }}>
                            <button
                                onClick={() => {
                                    setErrorMsg(null);
                                    setSuccessMsg(null);
                                    if (step === 'register' && regSubStep > 1) setRegSubStep(prev => prev - 1);
                                    else if (step === 'recover' && recoverSubStep > 1) setRecoverSubStep(prev => prev - 1);
                                    else if (step === 'recover') setStep('login');
                                    else navigate(-1);
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', fontSize: '12px', fontWeight: 'bold' }}
                            >
                                <ChevronLeft size={16} />
                                {step === 'register' && regSubStep > 1 ? "Anterior" : step === 'recover' && recoverSubStep > 1 ? "Volver" : step === 'recover' ? "Regresar" : "Cancelar"}
                            </button>

                            <Button
                                variant="primary"
                                size="sm"
                                disabled={isLoading}
                                onClick={(e) => {
                                    if (step === 'login') submitLogin(e);
                                    else handleNextStep();
                                }}
                                style={{ padding: '8px 24px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}
                            >
                                {isLoading ? "Procesando..." : (
                                    <>
                                        {step === 'login' && "Ingresar al sistema"}
                                        {step === 'register' && (regSubStep < 3 ? <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>Siguiente <ArrowRight size={14} /></span> : "Finalizar Registro")}
                                        {step === 'recover' && (recoverSubStep === 1 ? <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>Enviar código <ArrowRight size={14} /></span> : "Cambiar Contraseña")}
                                    </>
                                )}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <Modal
                isOpen={isTermsModalOpen}
                onClose={() => setIsTermsModalOpen(false)}
                title="Términos y Condiciones de Uso"
                style={{ width: '1000px', maxWidth: '95vw' }}
            >
                <div style={{ height: '450px', overflowY: 'auto', paddingRight: '15px', fontSize: '13px', color: 'var(--text-light)', lineHeight: '1.7' }}>
                    <h4 style={{ color: 'var(--color-dark)', marginBottom: '8px', fontSize: '15px' }}>1. Aceptación de los Términos</h4>
                    <p style={{ marginBottom: '16px' }}>
                        Al acceder y utilizar la plataforma 4 NEXUS, usted acepta estar sujeto a estos Términos y Condiciones, así como a todas las leyes y regulaciones aplicables. Si no está de acuerdo con alguno de estos términos, tiene prohibido usar o acceder a este sitio. Los materiales contenidos en este sitio web están protegidos por las leyes de derechos de autor y marcas registradas aplicables.
                    </p>
                    <h4 style={{ color: 'var(--color-dark)', marginBottom: '8px', fontSize: '15px' }}>2. Uso de la Plataforma y Servicios</h4>
                    <p style={{ marginBottom: '16px' }}>
                        Nuestra plataforma está diseñada para la gestión de vuelos autónomos, servicios de drones y operaciones relacionadas. Usted se compromete a utilizar los servicios de manera ética y de acuerdo con las regulaciones aeronáuticas vigentes en su país. Queda estrictamente prohibido el uso de la plataforma para actividades ilícitas, espionaje, o cualquier acción que viole la privacidad de terceros.
                    </p>
                    <h4 style={{ color: 'var(--color-dark)', marginBottom: '8px', fontSize: '15px' }}>3. Registro y Seguridad de la Cuenta</h4>
                    <p style={{ marginBottom: '16px' }}>
                        Para acceder a ciertas funciones, debe registrarse y crear una cuenta. Usted es responsable de mantener la confidencialidad de su contraseña y de todas las actividades que ocurran bajo su cuenta. Nos reservamos el derecho de suspender o cancelar cuentas que violen las normas de seguridad, presenten actividad sospechosa o incumplan estos términos. Usted acepta notificarnos inmediatamente cualquier uso no autorizado de su cuenta.
                    </p>
                    <h4 style={{ color: 'var(--color-dark)', marginBottom: '8px', fontSize: '15px' }}>4. Política de Privacidad y Datos Personales</h4>
                    <p style={{ marginBottom: '16px' }}>
                        Sus datos personales (nombre, correo electrónico, teléfono y documento de identidad) serán tratados de acuerdo con nuestra Política de Privacidad. Utilizamos esta información para la creación de su cuenta, la asignación de misiones, la facturación y la comunicación necesaria para el funcionamiento de la plataforma. No compartiremos su información con terceros sin su consentimiento, salvo que sea requerido por ley.
                    </p>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px', paddingTop: '15px', borderTop: '1px solid var(--light-gray)' }}>
                    <Button variant="outline-dark" size="sm" onClick={() => setIsTermsModalOpen(false)}>Cerrar</Button>
                    <Button variant="primary" size="sm" onClick={() => { setTermsAccepted(true); setIsTermsModalOpen(false); }}>Aceptar Términos</Button>
                </div>
            </Modal>
        </div>
    );
};

export default Login;