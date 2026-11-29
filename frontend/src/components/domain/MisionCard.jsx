import { useState } from 'react';
import { MapPin, Calendar, Clock, Check, X, Play, CheckCircle, User, Edit2, XCircle, Save, AlertTriangle, DollarSign, Mail, Copy, Loader2 } from 'lucide-react';
import { Button, Badge, Modal, Input, Alert } from '../ui';

export const MisionCard = ({ mision, onStatusChange, onEdit, isPersonal, onDismiss }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [isCanceling, setIsCanceling] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMsg, setErrorMsg] = useState(null);
    const [copiedField, setCopiedField] = useState(null);
    const [actionLoading, setActionLoading] = useState(null);

    const loggedUserEmail = (() => {
        try { return JSON.parse(localStorage.getItem('usuario') || '{}').email; } 
        catch { return null; }
    })();

    const [editForm, setEditForm] = useState({
        cliente_nombre: mision.cliente_nombre || '',
        cliente_email: mision.cliente_email || '',
        ubicacion: mision.ubicacion || '',
        area_size: mision.area_size || '',
        fecha_programada: mision.fecha_programada ? new Date(mision.fecha_programada).toISOString().split('T')[0] : '',
        dron_asignado: mision.dron_asignado || '',
        categoria: mision.categoria || '',
        descripcion: mision.descripcion || ''
    });

    const getBadgeColor = (estado) => {
        switch (estado) {
            case 'PENDIENTE': return 'warning';
            case 'ACEPTADA': return 'info';
            case 'EN_CURSO': return 'primary';
            case 'COMPLETADA': return 'success';
            case 'RECHAZADA':
            case 'CANCELADA': return 'danger';
            default: return 'dark';
        }
    };

    const formatearFecha = (fechaStr) => {
        if (!fechaStr) return 'N/A';
        try {
            const date = new Date(fechaStr);
            if (isNaN(date.getTime())) return fechaStr;
            return date.toLocaleDateString('es-HN', { year: 'numeric', month: 'short', day: 'numeric' });
        } catch {
            return fechaStr;
        }
    };

    const handleCopy = async (field, value) => {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopiedField(field);
            setTimeout(() => setCopiedField(null), 2000);
        } catch {
            try {
                const textarea = document.createElement('textarea');
                textarea.value = value;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                setCopiedField(field);
                setTimeout(() => setCopiedField(null), 2000);
            } catch (fallbackError) {
                console.error(fallbackError);
            }
        }
    };

    const cardStyle = {
        background: "var(--white)",
        borderRadius: "10px",
        border: mision.estado === 'EN_CURSO' ? "1px solid var(--color-primary)" : "1px solid var(--light-gray)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        boxSizing: "border-box",
        position: "relative",
        boxShadow: mision.estado === 'EN_CURSO' ? "0 4px 15px rgba(4, 201, 166, 0.15)" : "0 2px 10px rgba(0,0,0,0.02)",
        transition: "transform 0.3s ease, box-shadow 0.3s ease",
    };

    const hoverEffect = {
        onMouseEnter: (e) => {
            e.currentTarget.style.transform = "translateY(-3px)";
            e.currentTarget.style.boxShadow = mision.estado === 'EN_CURSO' ? "0 8px 20px rgba(4, 201, 166, 0.2)" : "0 8px 20px rgba(0,0,0,0.06)";
        },
        onMouseLeave: (e) => {
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = mision.estado === 'EN_CURSO' ? "0 4px 15px rgba(4, 201, 166, 0.15)" : "0 2px 10px rgba(0,0,0,0.02)";
        }
    };

    const inlineCopyButtonStyle = {
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        color: 'var(--text-light)',
        padding: '4px',
        borderRadius: '6px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'background 0.2s, color 0.2s',
        flexShrink: 0
    };

    const modalLabelStyle = {
        display: 'block',
        fontSize: '12px',
        fontWeight: 'bold',
        color: 'var(--text-light)',
        marginBottom: '6px'
    };

    const modalTextareaStyle = {
        width: '100%',
        padding: '12px',
        borderRadius: '8px',
        border: '1px solid var(--light-gray)',
        fontSize: '14px',
        fontFamily: 'inherit',
        color: 'var(--color-dark)',
        outline: 'none',
        resize: 'vertical',
        boxSizing: 'border-box'
    };

    const handleEditChange = (e) => {
        setEditForm({ ...editForm, [e.target.name]: e.target.value });
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        setErrorMsg(null);

        if (!editForm.ubicacion.trim() || !editForm.fecha_programada || !editForm.dron_asignado.trim() || !editForm.categoria.trim()) {
            setErrorMsg('Los campos: Ubicación, Fecha, Dron y Cultivo/Categoría son obligatorios.');
            return;
        }

        if (!isPersonal && !editForm.cliente_nombre.trim()) {
            setErrorMsg('El nombre del cliente es obligatorio para servicios a terceros.');
            return;
        }

        setIsSaving(true);
        try {
            await onEdit(mision.id, editForm);
            setIsEditing(false);
        } catch (error) {
            setErrorMsg(error.message || 'Error al guardar los cambios.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleAction = async (nuevoEstado) => {
        setActionLoading(nuevoEstado);
        try {
            await onStatusChange(mision.id, nuevoEstado);
        } catch (error) {
            console.error(error);
        } finally {
            setActionLoading(null);
        }
    };

    const handleConfirmCancel = async () => {
        setActionLoading('CANCELADA');
        try {
            await onStatusChange(mision.id, 'CANCELADA');
            setIsCanceling(false);
        } catch (error) {
            setErrorMsg(error.message || 'Error al cancelar la misión.');
        } finally {
            setActionLoading(null);
        }
    };

    const esTerminal = ['COMPLETADA', 'RECHAZADA', 'CANCELADA'].includes(mision.estado);

    return (
        <>
            <article style={cardStyle} {...hoverEffect}>
                <div style={{ height: '60px', backgroundColor: 'var(--color-dark)', position: 'relative', padding: '10px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.7)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                        {isPersonal ? 'Uso Personal' : 'Servicio a Terceros'}
                    </span>
                    <h3 style={{ margin: '2px 0 0 0', fontSize: '15px', color: 'var(--white)', fontWeight: 'bold', textTransform: 'capitalize', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {mision.categoria}
                    </h3>
                    <div style={{ position: 'absolute', top: '10px', right: '12px' }}>
                        <Badge text={mision.estado} color={getBadgeColor(mision.estado)} />
                    </div>
                </div>

                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                        <MapPin size={16} color="var(--color-primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        <span style={{ wordBreak: 'break-word', color: 'var(--color-dark)' }}>{mision.ubicacion || 'Sin ubicación registrada'}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                        <Calendar size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                        <span style={{ color: 'var(--color-dark)' }}>{formatearFecha(mision.fecha_programada)}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                        <Clock size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                        <span style={{ color: 'var(--color-dark)' }}>{mision.dron_asignado || 'Dron por asignar'}</span>
                    </div>

                    {!isPersonal && mision.precio && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                            <DollarSign size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                            <span style={{ color: 'var(--color-dark)' }}>Precio: <strong>L {Number(mision.precio).toLocaleString('es-HN', { minimumFractionDigits: 2 })}</strong></span>
                        </div>
                    )}

                    {!isPersonal && mision.cliente_nombre && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                            <User size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                            <span style={{ color: 'var(--color-dark)' }}>Cliente: <strong>{mision.cliente_nombre}</strong></span>
                        </div>
                    )}

                    {!isPersonal && mision.cliente_email && mision.cliente_email !== loggedUserEmail && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-light)' }}>
                            <Mail size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                            <span style={{ color: 'var(--color-dark)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={mision.cliente_email}>
                                {mision.cliente_email}
                            </span>
                            <button type="button" onClick={() => handleCopy('cliente_email', mision.cliente_email)} style={inlineCopyButtonStyle} title={copiedField === 'cliente_email' ? 'Copiado' : 'Copiar correo'}>
                                {copiedField === 'cliente_email' ? <Check size={14} color="var(--color-success)" /> : <Copy size={14} />}
                            </button>
                        </div>
                    )}

                    <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: 'var(--color-dark)', backgroundColor: 'var(--bg-color)', padding: '10px', borderRadius: '6px', border: '1px solid var(--light-gray)', whiteSpace: 'pre-line', wordBreak: 'break-word', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {mision.descripcion || "Sin descripción adicional."}
                    </p>

                    <div style={{ marginTop: 'auto', paddingTop: '16px' }}>
                        {esTerminal ? (
                            <Button variant="outline-dark" size="sm" style={{ width: '100%', display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => onDismiss && onDismiss(mision.id)}>
                                <Check size={14} /> Entendido
                            </Button>
                        ) : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {mision.estado === 'PENDIENTE' && (
                                    <>
                                        <Button variant="primary" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => handleAction('ACEPTADA')} disabled={!!actionLoading}>
                                            {actionLoading === 'ACEPTADA' ? <><Loader2 size={14} className="spin" /> Aceptando...</> : <><Check size={14} /> Aceptar</>}
                                        </Button>
                                        <Button variant="outline-danger" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => handleAction('RECHAZADA')} disabled={!!actionLoading}>
                                            {actionLoading === 'RECHAZADA' ? <><Loader2 size={14} className="spin" /> Rechazando...</> : <><X size={14} /> Rechazar</>}
                                        </Button>
                                    </>
                                )}

                                {mision.estado === 'ACEPTADA' && (
                                    <>
                                        <Button variant="dark" size="sm" style={{ width: '100%', display: 'flex', gap: '6px', justifyContent: 'center', marginBottom: '8px', padding: '8px 10px' }} onClick={() => handleAction('EN_CURSO')} disabled={!!actionLoading}>
                                            {actionLoading === 'EN_CURSO' ? <><Loader2 size={14} className="spin" /> Iniciando...</> : <><Play size={14} /> Iniciar Vuelo</>}
                                        </Button>
                                        <Button variant="outline-dark" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => setIsEditing(true)} disabled={!!actionLoading}>
                                            <Edit2 size={14} /> Editar
                                        </Button>
                                        <Button variant="outline-danger" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => setIsCanceling(true)} disabled={!!actionLoading}>
                                            <XCircle size={14} /> Cancelar
                                        </Button>
                                    </>
                                )}

                                {mision.estado === 'EN_CURSO' && (
                                    <>
                                        <Button variant="success" size="sm" style={{ width: '100%', display: 'flex', gap: '6px', justifyContent: 'center', marginBottom: '8px', padding: '8px 10px' }} onClick={() => handleAction('COMPLETADA')} disabled={!!actionLoading}>
                                            {actionLoading === 'COMPLETADA' ? <><Loader2 size={14} className="spin" /> Completando...</> : <><CheckCircle size={14} /> Completar</>}
                                        </Button>
                                        <Button variant="outline-dark" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => setIsEditing(true)} disabled={!!actionLoading}>
                                            <Edit2 size={14} /> Editar
                                        </Button>
                                        <Button variant="outline-danger" size="sm" style={{ flex: 1, display: 'flex', gap: '6px', justifyContent: 'center', padding: '8px 10px' }} onClick={() => setIsCanceling(true)} disabled={!!actionLoading}>
                                            <XCircle size={14} /> Cancelar
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </article>

            <Modal isOpen={isEditing} onClose={() => setIsEditing(false)} title={`Editar Misión MIS-${String(mision.id).padStart(4, '0')}`}>
                <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {errorMsg && <Alert type="danger" title="Error" message={errorMsg} onClose={() => setErrorMsg(null)} />}
                    {!isPersonal && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            <div>
                                <label style={modalLabelStyle}>Cliente</label>
                                <Input name="cliente_nombre" value={editForm.cliente_nombre} onChange={handleEditChange} required />
                            </div>
                            <div>
                                <label style={modalLabelStyle}>Correo del Cliente</label>
                                <Input type="email" name="cliente_email" value={editForm.cliente_email} onChange={handleEditChange} placeholder="cliente@ejemplo.com" />
                            </div>
                        </div>
                    )}
                    <div>
                        <label style={modalLabelStyle}>Ubicación</label>
                        <Input name="ubicacion" value={editForm.ubicacion} onChange={handleEditChange} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={modalLabelStyle}>Fecha</label>
                            <Input type="date" name="fecha_programada" value={editForm.fecha_programada} onChange={handleEditChange} required />
                        </div>
                        <div>
                            <label style={modalLabelStyle}>Área / Tamaño</label>
                            <Input name="area_size" value={editForm.area_size} onChange={handleEditChange} />
                        </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                        <div>
                            <label style={modalLabelStyle}>Dron Asignado</label>
                            <Input name="dron_asignado" value={editForm.dron_asignado} onChange={handleEditChange} required />
                        </div>
                        <div>
                            <label style={modalLabelStyle}>Cultivo / Categoría</label>
                            <Input name="categoria" value={editForm.categoria} onChange={handleEditChange} required />
                        </div>
                    </div>
                    <div>
                        <label style={modalLabelStyle}>Descripción</label>
                        <textarea name="descripcion" value={editForm.descripcion} onChange={handleEditChange} placeholder="Detalles de la misión..." rows={3} style={modalTextareaStyle} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                        <Button variant="outline-dark" size="sm" type="button" onClick={() => setIsEditing(false)}>Cancelar</Button>
                        <Button variant="primary" size="sm" type="submit" disabled={isSaving}>{isSaving ? 'Guardando...' : 'Guardar Cambios'}</Button>
                    </div>
                </form>
            </Modal>

            <Modal isOpen={isCanceling} onClose={() => setIsCanceling(false)} title="Confirmar Cancelación">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--color-danger)' }}>
                        <AlertTriangle size={32} />
                        <h3 style={{ margin: 0, fontSize: '18px' }}>¿Estás seguro de cancelar esta misión?</h3>
                    </div>
                    <div style={{ backgroundColor: 'var(--bg-color)', padding: '16px', borderRadius: '8px', border: '1px solid var(--light-gray)' }}>
                        <p style={{ margin: '0 0 8px 0', fontSize: '14px' }}><strong>Identificador:</strong> MIS-{String(mision.id).padStart(4, '0')}</p>
                        {!isPersonal && <p style={{ margin: 0, fontSize: '14px' }}><strong>Cliente:</strong> {mision.cliente_nombre}</p>}
                    </div>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-light)' }}>Esta acción no se puede deshacer y la misión se retirará de tu lista activa.</p>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                        <Button variant="outline-dark" size="sm" onClick={() => setIsCanceling(false)} disabled={actionLoading === 'CANCELADA'}>Volver</Button>
                        <Button variant="danger" size="sm" onClick={handleConfirmCancel} disabled={actionLoading === 'CANCELADA'}>
                            {actionLoading === 'CANCELADA' ? <><Loader2 size={14} className="spin" /> Cancelando...</> : 'Sí, cancelar'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </>
    );
};