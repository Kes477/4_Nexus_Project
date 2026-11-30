import { useEffect, useMemo, useState } from 'react';
import {
    Users, UserCheck, UserMinus, ShieldAlert, Eye, RefreshCw, Plane, Check, 
    Power, Settings, Shield, UserCog, Link as LinkIcon, ChevronDown, ChevronUp
} from 'lucide-react';

import { Button, SearchBar, Select, Badge, Modal, Tabs } from '../../components/ui';
import { listarUsuarios } from '../../api/usuariosService';
import { useSesion } from '../../hooks/useSesion';
import { PERMISOS, obtenerEtiquetaPermiso } from '../../config/permisos';

import FormularioEmpleado from '../../components/admin/FormularioEmpleado';
import FormularioEdicionUsuario from '../../components/admin/FormularioEdicionUsuario';
import FormularioEstadoUsuario from '../../components/admin/FormularioEstadoUsuario';
import AsignacionRolesModal from '../../components/admin/AsignacionRolesModal';
import PermisosUsuarioModal from '../../components/admin/PermisosUsuarioModal';
import PerfilesUsuarioModal from '../../components/admin/PerfilesUsuarioModal';
import ActivacionUsuarioModal from '../../components/admin/ActivacionUsuarioModal';

const ESTADOS = { A: 'Activo', I: 'Inactivo', S: 'Suspendido', B: 'Bloqueado' };
const COLORES = { A: 'success', I: 'warning', S: 'warning', B: 'warning' };

const estiloTarjeta = { padding: '20px', backgroundColor: 'var(--white)', border: '1px solid var(--light-gray)', borderRadius: '8px' };
const estiloCelda = { padding: '16px', textAlign: 'center', borderBottom: '1px solid var(--light-gray)', fontSize: '14px' };

function Indicador({ titulo, cantidad, Icono }) {
    const IconComponent = Icono;
    return (
        <div style={estiloTarjeta}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text-light)' }}>
                <span>{titulo}</span>
                {IconComponent && <IconComponent size={20} />}
            </div>
            <h2 style={{ margin: '12px 0 0', fontSize: '30px', fontWeight: '800', color: 'var(--color-dark)' }}>{cantidad}</h2>
        </div>
    );
}

function EstadoUsuario({ estado }) {
    return <Badge text={ESTADOS[estado] || estado} color={COLORES[estado] || 'info'} />;
}

export default function AdminUsuarios() {
    const { usuario: usuarioSesion, tienePermiso } = useSesion();

    const [usuarios, setUsuarios] = useState([]);
    const [solicitudesPiloto, setSolicitudesPiloto] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [recarga, setRecarga] = useState(0);

    const [activeTab, setActiveTab] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [rolFilter, setRolFilter] = useState('ALL');
    const [procesandoSolicitud, setProcesandoSolicitud] = useState(false);

    const [selectedUser, setSelectedUser] = useState(null);
    const [usuarioRoles, setUsuarioRoles] = useState(null);
    const [usuarioPermisos, setUsuarioPermisos] = useState(null);
    const [usuarioPerfiles, setUsuarioPerfiles] = useState(null);
    const [usuarioActivacion, setUsuarioActivacion] = useState(null);
    const [usuarioEdicion, setUsuarioEdicion] = useState(null);
    const [usuarioEstado, setUsuarioEstado] = useState(null);
    const [mostrarRegistro, setMostrarRegistro] = useState(false);
    const [mensaje, setMensaje] = useState('');

    const [permisosModalOpen, setPermisosModalOpen] = useState(false);
    const [permisosDetallados, setPermisosDetallados] = useState([]);
    const [cargandoPermisos, setCargandoPermisos] = useState(false);
    const [acordeonAbierto, setAcordeonAbierto] = useState(null);

    const puedeAsignarRoles = tienePermiso(PERMISOS.ASIGNAR_ROLES) && tienePermiso(PERMISOS.CONSULTAR_ROLES);
    const puedeGestionarEstado = tienePermiso(PERMISOS.GESTIONAR_ESTADOS);
    const puedeEditar = tienePermiso(PERMISOS.EDITAR_USUARIOS);
    const puedeRegistrar = tienePermiso(PERMISOS.REGISTRAR_USUARIOS);
    const puedeConsultar = tienePermiso(PERMISOS.CONSULTAR_USUARIOS);
    const puedeConsultarSolicitudes = tienePermiso(
        PERMISOS.CONSULTAR_SOLICITUDES_PILOTO
    );
    const puedeAprobarSolicitudes = puedeConsultarSolicitudes &&
        tienePermiso(PERMISOS.APROBAR_SOLICITUDES_PILOTO);

    function actualizarVista(nuevoMensaje) {
        setMensaje(nuevoMensaje);
        setSelectedUser(null);
        setRecarga(n => n + 1);
    }

    useEffect(() => {
        if (!puedeConsultar) return;
        const controller = new AbortController();

        async function cargarDatos() {
            setCargando(true);
            setError('');
            try {
                const token = localStorage.getItem('access_token');
                const headers = { 'Authorization': `Bearer ${token}` };
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

                const datos = await listarUsuarios({ ordering: '-id' }, controller.signal);
                if (controller.signal.aborted) return;

                setUsuarios(Array.isArray(datos) ? datos : (datos.results || []));

                if (puedeConsultarSolicitudes) {
                    const resSolicitudes = await fetch(
                        `${API_URL}/gestion/solicitudes-piloto/`,
                        { headers, signal: controller.signal }
                    );

                    if (resSolicitudes.ok) {
                        const datosSolicitudes = await resSolicitudes.json();

                        if (!controller.signal.aborted) {
                            setSolicitudesPiloto(
                                Array.isArray(datosSolicitudes)
                                    ? datosSolicitudes
                                    : (datosSolicitudes.results || [])
                            );
                        }
                    }
                } else {
                    setSolicitudesPiloto([]);
                }
            } catch (err) {
                if (!controller.signal.aborted) setError(err.message || 'Error al cargar datos.');
            } finally {
                if (!controller.signal.aborted) setCargando(false);
            }
        }
        cargarDatos();
        return () => controller.abort();
    }, [recarga, puedeConsultar, puedeConsultarSolicitudes]);

    useEffect(() => {
        if (!puedeConsultarSolicitudes) {
            setActiveTab(tab => tab === 5 ? 0 : tab);
        }
    }, [puedeConsultarSolicitudes]);

    const esCliente = (usuario) => {
        const roles = usuario.roles || [];
        return roles.includes('Cliente') && !roles.some(r => ['Piloto', 'Tecnico', 'Vendedor', 'Administrador'].includes(r)) && !usuario.perfiles?.includes('empleado');
    };
    const esPiloto = (usuario) => usuario.roles?.includes('Piloto');
    const esTecnico = (usuario) => usuario.roles?.includes('Tecnico');
    const esInterno = (usuario) => !esCliente(usuario);

    const rolesDisponibles = useMemo(() => [...new Set(usuarios.flatMap(u => u.roles || []))].sort(), [usuarios]);
    const esSolicitudesTab = puedeConsultarSolicitudes && activeTab === 5;

    const filtrados = useMemo(() => {
        if (esSolicitudesTab) return [];
        const texto = searchTerm.trim().toLowerCase();
        return usuarios.filter(u => {
            if (activeTab === 1 && !esCliente(u)) return false;
            if (activeTab === 2 && !esPiloto(u)) return false;
            if (activeTab === 3 && !esTecnico(u)) return false;
            if (activeTab === 4 && !esInterno(u)) return false;
            if (statusFilter !== 'ALL' && u.estado_cuenta !== statusFilter) return false;
            if (rolFilter !== 'ALL' && !u.roles?.includes(rolFilter)) return false;
            return [u.nombre_completo, u.first_name, u.last_name, u.email, u.no_identificacion].join(' ').toLowerCase().includes(texto);
        });
    }, [usuarios, activeTab, searchTerm, statusFilter, rolFilter, esSolicitudesTab]);

    const totalActivos = usuarios.filter(u => u.estado_cuenta === 'A').length;
    const totalInactivos = usuarios.filter(u => u.estado_cuenta === 'I').length;
    const totalRestringidos = usuarios.filter(u => ['S', 'B'].includes(u.estado_cuenta)).length;

    const handleAprobarSolicitud = async (solicitudId) => {
        if (!puedeAprobarSolicitudes) return;
        setProcesandoSolicitud(true);
        try {
            const token = localStorage.getItem('access_token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
            const res = await fetch(`${API_URL}/gestion/solicitudes-piloto/${solicitudId}/aprobar/`, {
                method: 'PATCH',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (!res.ok) throw new Error((await res.json()).detail || 'Error al aprobar.');
            actualizarVista('¡Usuario convertido a Piloto exitosamente!');
        } catch (err) { setError(err.message); } finally { setProcesandoSolicitud(false); }
    };

    const handleVerPermisos = async (usuario) => {
        setCargandoPermisos(true);
        setPermisosModalOpen(true);
        setPermisosDetallados([]);
        setAcordeonAbierto(null);

        try {
            const token = localStorage.getItem('access_token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
            const res = await fetch(`${API_URL}/gestion/usuarios/${usuario.id}/permisos/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                setPermisosDetallados(data.permisos_efectivos || []);
            } else { throw new Error('No se pudieron cargar los permisos.'); }
        } catch (err) { setError(err.message); } finally { setCargandoPermisos(false); }
    };

    const permisosAgrupados = useMemo(() => {
        const grupos = {};
        permisosDetallados.forEach(p => {
            const [modulo, codename] = p.split('.');
            if (!grupos[modulo]) grupos[modulo] = [];
            grupos[modulo].push(codename);
        });
        return grupos;
    }, [permisosDetallados]);

    if (!puedeConsultar) return <div style={{ padding: '32px' }}>No tienes permiso para consultar usuarios.</div>;

    const tabsConfig = [
        `Todos (${usuarios.length})`,
        `Clientes (${usuarios.filter(esCliente).length})`,
        `Pilotos (${usuarios.filter(esPiloto).length})`,
        `Técnicos (${usuarios.filter(esTecnico).length})`,
        `Internos (${usuarios.filter(esInterno).length})`,
        <span key="sol" style={{ display: 'flex', alignItems: 'center' }}>
            Solicitudes {solicitudesPiloto.length > 0 && <span style={{ backgroundColor: '#dc2626', color: 'white', borderRadius: '12px', padding: '2px 8px', fontSize: '11px', fontWeight: 'bold', marginLeft: '8px' }}>{solicitudesPiloto.length}</span>}
        </span>
    ];

    return (
        <div style={{ padding: '32px', width: '100%', boxSizing: 'border-box', color: 'var(--color-dark)', backgroundColor: 'var(--bg-color)' }}>
            
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
                <div>
                    <h1 style={{ margin: 0 }}>Gestión de usuarios</h1>
                    <p style={{ color: 'var(--text-light)' }}>Administración de cuentas y accesos.</p>
                </div>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    {puedeRegistrar && (
                        <Button variant="primary" onClick={() => { setMensaje(''); setMostrarRegistro(true); }}>
                            + Registrar empleado
                        </Button>
                    )}
                    <Button variant="outline-dark" onClick={() => setRecarga(n => n + 1)} disabled={cargando}>
                        <RefreshCw size={16} /> Actualizar
                    </Button>
                </div>
            </div>

            {/* Indicadores */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '28px' }}>
                <Indicador titulo="Usuarios registrados" cantidad={cargando || error ? '—' : usuarios.length} Icono={Users} />
                <Indicador titulo="Cuentas activas" cantidad={cargando || error ? '—' : totalActivos} Icono={UserCheck} />
                <Indicador titulo="Cuentas inactivas" cantidad={cargando || error ? '—' : totalInactivos} Icono={UserMinus} />
                <Indicador titulo="Suspendidas o bloqueadas" cantidad={cargando || error ? '—' : totalRestringidos} Icono={ShieldAlert} />
            </div>

            <Tabs
                tabs={puedeConsultarSolicitudes ? tabsConfig : tabsConfig.slice(0, 5)}
                activeTab={esSolicitudesTab ? 5 : Math.min(activeTab, 4)}
                onChange={setActiveTab}
            />

            {/* Filtros */}
            {!esSolicitudesTab && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', margin: '24px 0' }}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                        <SearchBar placeholder="Nombre, correo o identificación..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                    </div>
                    <Select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} options={[
                        { value: 'ALL', label: 'Todos los estados' }, { value: 'A', label: 'Activos' },
                        { value: 'I', label: 'Inactivos' }, { value: 'S', label: 'Suspendidos' }, { value: 'B', label: 'Bloqueados' }
                    ]} />
                    <Select value={rolFilter} onChange={e => setRolFilter(e.target.value)} options={[
                        { value: 'ALL', label: 'Todos los roles' },
                        ...rolesDisponibles.map(rol => ({ value: rol, label: rol }))
                    ]} />
                </div>
            )}

            {mensaje && <p role="status" style={{ color: 'var(--color-success)', padding: '12px', fontWeight: 'bold', textAlign: 'center' }}>{mensaje}</p>}
            {error && <p role="alert" style={{ color: '#dc2626', padding: '12px', fontWeight: 'bold', textAlign: 'center' }}>{error}</p>}

            {/* Tabla Principal */}
            <div style={{ ...estiloTarjeta, padding: 0, overflowX: 'auto', marginTop: esSolicitudesTab ? '24px' : '0' }}>
                {!esSolicitudesTab ? (
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '750px' }}>
                        <thead style={{ backgroundColor: 'var(--bg-color)' }}>
                            <tr>{['ID', 'Usuario', 'Correo electrónico', 'Roles', 'Estado', 'Acciones'].map(titulo => <th key={titulo} style={estiloCelda}>{titulo}</th>)}</tr>
                        </thead>
                        <tbody>
                            {cargando && <tr><td colSpan={6} style={estiloCelda}>Cargando usuarios...</td></tr>}
                            {!cargando && !error && filtrados.map(usuario => (
                                <tr key={usuario.id}>
                                    <td style={estiloCelda}>{usuario.id}</td>
                                    <td style={estiloCelda}><strong>{usuario.nombre_completo || `${usuario.first_name} ${usuario.last_name}`}</strong></td>
                                    <td style={estiloCelda}>{usuario.email}</td>
                                    <td style={estiloCelda}>{usuario.roles?.join(', ') || 'Sin roles'}</td>
                                    <td style={estiloCelda}><EstadoUsuario estado={usuario.estado_cuenta} /></td>
                                    <td style={estiloCelda}>
                                        <Button variant="outline-dark" size="sm" onClick={() => setSelectedUser(usuario)}>
                                            <Eye size={14} /> Ver
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                            {!cargando && !error && filtrados.length === 0 && <tr><td colSpan={6} style={estiloCelda}>No se encontraron usuarios en esta categoría.</td></tr>}
                        </tbody>
                    </table>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '750px' }}>
                        <thead style={{ backgroundColor: 'var(--bg-color)' }}>
                            <tr>{['Fecha', 'Usuario Solicitante', 'Licencia', 'Certificación', 'Acciones'].map(titulo => <th key={titulo} style={estiloCelda}>{titulo}</th>)}</tr>
                        </thead>
                        <tbody>
                            {cargando && <tr><td colSpan={5} style={estiloCelda}>Cargando solicitudes...</td></tr>}
                            {!cargando && solicitudesPiloto.map(sol => (
                                <tr key={sol.id}>
                                    <td style={estiloCelda}>{sol.fecha_solicitud ? new Date(sol.fecha_solicitud).toLocaleDateString('es-HN') : 'Reciente'}</td>
                                    <td style={estiloCelda}><strong>{sol.usuario_nombre}</strong><br /><span style={{ fontSize: '12px', color: 'var(--text-light)' }}>{sol.usuario_email}</span></td>
                                    <td style={estiloCelda}>{sol.numero_licencia_aeronautica}</td>
                                    <td style={estiloCelda}>{sol.tipo_certificacion || 'N/A'}</td>
                                    <td style={estiloCelda}>
                                        <Button variant="primary" size="sm" onClick={() => handleAprobarSolicitud(sol.id)} disabled={!puedeAprobarSolicitudes || procesandoSolicitud}>
                                            <Check size={14} /> {procesandoSolicitud ? 'Aprobando...' : 'Aprobar Piloto'}
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                            {!cargando && solicitudesPiloto.length === 0 && <tr><td colSpan={5} style={estiloCelda}>No hay solicitudes de piloto pendientes.</td></tr>}
                        </tbody>
                    </table>
                )}
            </div>

            {/* Modales Auxiliares */}
            {mostrarRegistro && puedeRegistrar && <FormularioEmpleado onClose={() => setMostrarRegistro(false)} onRegistrado={() => actualizarVista('Empleado registrado correctamente.')} />}
            {usuarioEstado && puedeGestionarEstado && <FormularioEstadoUsuario usuario={usuarioEstado} onClose={() => setUsuarioEstado(null)} onActualizado={(u) => actualizarVista(`Estado actualizado. ID: ${u.id}`)} />}
            {usuarioEdicion && puedeEditar && <FormularioEdicionUsuario usuario={usuarioEdicion} onClose={() => setUsuarioEdicion(null)} onActualizado={(u) => actualizarVista(`Usuario actualizado. ID: ${u.id}`)} />}
            {usuarioActivacion && <ActivacionUsuarioModal usuario={usuarioActivacion} onClose={() => setUsuarioActivacion(null)} />}
            {usuarioPerfiles && <PerfilesUsuarioModal usuario={usuarioPerfiles} onClose={() => setUsuarioPerfiles(null)} onActualizado={() => actualizarVista('Perfil actualizado correctamente.')} />}
            {usuarioRoles && <AsignacionRolesModal usuario={usuarioRoles} onClose={() => setUsuarioRoles(null)} onActualizado={(u) => actualizarVista(`Roles actualizados. ID: ${u.id}`)} />}
            {usuarioPermisos && <PermisosUsuarioModal usuario={usuarioPermisos} onClose={() => setUsuarioPermisos(null)} />}

            {/* MODAL PRINCIPAL DE INFORMACIÓN DEL USUARIO */}
            <Modal isOpen={Boolean(selectedUser)} onClose={() => setSelectedUser(null)} title="Información del usuario">
                {selectedUser && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div>
                                <h3 style={{ margin: '0 0 4px 0' }}>{selectedUser.nombre_completo}</h3>
                                <p style={{ margin: 0, color: 'var(--text-light)', fontSize: '14px' }}>{selectedUser.email}</p>
                                <p style={{ margin: '4px 0 0 0', color: 'var(--text-light)', fontSize: '14px' }}>ID: {selectedUser.no_identificacion}</p>
                            </div>
                            <EstadoUsuario estado={selectedUser.estado_cuenta} />
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '14px', padding: '16px', backgroundColor: 'var(--bg-color)', borderRadius: '8px' }}>
                            <div>
                                <span style={{ fontWeight: 'bold', color: 'var(--color-dark)', display: 'block', marginBottom: '4px' }}>Roles:</span>
                                <span style={{ color: 'var(--text-light)' }}>{selectedUser.roles?.join(', ') || 'Sin roles'}</span>
                            </div>
                            <div>
                                <span style={{ fontWeight: 'bold', color: 'var(--color-dark)', display: 'block', marginBottom: '4px' }}>Perfiles:</span>
                                <span style={{ color: 'var(--text-light)' }}>{selectedUser.perfiles?.join(', ') || 'Sin perfiles'}</span>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                            {puedeEditar && (
                                <Button variant="primary" onClick={() => { setUsuarioEdicion(selectedUser); setSelectedUser(null); }} style={{ padding: '12px', fontSize: '15px' }}>
                                    Editar Información
                                </Button>
                            )}
                            {puedeGestionarEstado && selectedUser.id !== usuarioSesion?.id && (
                                <Button variant="outline-dark" onClick={() => { setUsuarioEstado(selectedUser); setSelectedUser(null); }} style={{ padding: '12px', fontSize: '15px' }}>
                                    <Power size={18} /> {selectedUser.estado_cuenta === 'A' ? 'Desactivar Cuenta' : 'Activar Cuenta'}
                                </Button>
                            )}
                            {puedeAsignarRoles && selectedUser.id !== usuarioSesion?.id && !selectedUser.roles?.includes('Administrador') && (
                                <Button variant="outline-dark" onClick={() => { setUsuarioRoles(selectedUser); setSelectedUser(null); }} style={{ padding: '12px', fontSize: '15px' }}>
                                    <Shield size={18} /> Asignar Roles
                                </Button>
                            )}
                            {usuarioSesion?.is_superuser === true && (
                                <Button variant="outline-dark" onClick={() => { setUsuarioPerfiles(selectedUser); setSelectedUser(null); }} style={{ padding: '12px', fontSize: '15px' }}>
                                    <UserCog size={18} /> Gestionar Perfiles
                                </Button>
                            )}
                            <Button variant="outline-dark" onClick={() => handleVerPermisos(selectedUser)} style={{ padding: '12px', fontSize: '15px' }}>
                                <Settings size={18} /> Ver permisos
                            </Button>
                            {usuarioSesion?.is_superuser === true && selectedUser.estado_cuenta === 'I' && selectedUser.roles?.length > 0 && !selectedUser.roles.includes('Administrador') && selectedUser.id !== usuarioSesion?.id && (
                                <Button variant="outline-dark" onClick={() => { setUsuarioActivacion(selectedUser); setSelectedUser(null); }} style={{ padding: '12px', fontSize: '15px' }}>
                                    <LinkIcon size={18} /> Enlace Activación
                                </Button>
                            )}
                        </div>
                        
                        <Button variant="outline-dark" onClick={() => setSelectedUser(null)} style={{ marginTop: '10px', padding: '12px', fontSize: '15px' }}>
                            Cerrar Ventana
                        </Button>
                    </div>
                )}
            </Modal>

            {/* MODAL DE PERMISOS (ACORDEÓN) */}
            <Modal isOpen={permisosModalOpen} onClose={() => setPermisosModalOpen(false)} title="Permisos efectivos">
                {cargandoPermisos ? (
                    <p style={{ textAlign: 'center', margin: 0 }}>Cargando permisos...</p>
                ) : permisosDetallados.length === 0 ? (
                    <p style={{ textAlign: 'center', margin: 0, color: 'var(--text-light)' }}>Este usuario no tiene permisos asignados.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {Object.entries(permisosAgrupados).map(([modulo, lista], index) => {
                            const isOpen = acordeonAbierto === index;
                            return (
                                <div key={modulo} style={{ border: '1px solid var(--light-gray)', borderRadius: '8px', overflow: 'hidden' }}>
                                    <button 
                                        onClick={() => setAcordeonAbierto(isOpen ? null : index)}
                                        style={{
                                            width: '100%', padding: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                            backgroundColor: isOpen ? 'var(--color-primary)' : 'var(--bg-color)',
                                            color: isOpen ? 'var(--white)' : 'var(--color-dark)',
                                            border: 'none', cursor: 'pointer', fontSize: '15px', fontWeight: 'bold', transition: 'all 0.2s'
                                        }}
                                    >
                                        <span style={{ textTransform: 'uppercase', letterSpacing: '0.5px' }}>{modulo}</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <span style={{ backgroundColor: isOpen ? 'rgba(255,255,255,0.2)' : 'var(--white)', padding: '4px 8px', borderRadius: '12px', fontSize: '12px' }}>
                                                {lista.length}
                                            </span>
                                            {isOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                        </div>
                                    </button>
                                    
                                    {isOpen && (
                                        <div style={{ padding: '16px', backgroundColor: 'var(--white)', borderTop: '1px solid var(--light-gray)' }}>
                                            <ul style={{ margin: 0, paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: 'var(--text-light)' }}>
                                                {lista.map(codename => (
                                                    <li key={codename}>
                                                        {obtenerEtiquetaPermiso(`${modulo}.${codename}`)}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
                <Button variant="primary" onClick={() => setPermisosModalOpen(false)} style={{ width: '100%', marginTop: '20px', padding: '14px' }}>
                    Cerrar
                </Button>
            </Modal>
        </div>
    );
}
