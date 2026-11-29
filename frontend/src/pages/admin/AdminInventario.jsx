import usePermisosInventario from '../../hooks/usePermisosInventario';
import GestionDrones from '../../components/admin/inventario/GestionDrones';
import MovimientoModal from '../../components/admin/inventario/MovimientoModal';
import Kardex from '../../components/admin/inventario/Kardex';
import { useEffect, useState, useMemo } from 'react';
import { Package, Boxes, Warehouse, ClipboardList, RefreshCw } from 'lucide-react';
import { Button, Tabs, Badge, SearchBar, Select } from '../../components/ui';
import { listarInventarios, listarAlmacenes } from '../../api/inventarioService';

import AlmacenModal from '../../components/admin/inventario/AlmacenModal';

import ExistenciaModal from '../../components/admin/inventario/ExistenciaModal';

const tarjeta = {
    padding: '20px',
    border: '1px solid var(--light-gray)',
    borderRadius: '8px',
    backgroundColor: 'var(--card-bg)'
};

const celda = {
    padding: '16px',
    borderBottom: '1px solid var(--light-gray)',
    textAlign: 'left',
    fontSize: '14px'
};

async function cargarLista(servicio, signal) {
    const registros = [];
    let pagina = 1;

    while (true) {
        const respuesta = await servicio({ page: pagina }, signal);

        if (Array.isArray(respuesta)) return respuesta;

        if (!Array.isArray(respuesta.results)) {
            throw new Error('Respuesta de la API incompatible.');
        }

        registros.push(...respuesta.results);

        if (!respuesta.next) return registros;

        pagina += 1;
    }
}

function Indicador({ titulo, cantidad, icono: Icono }) {
    return (
        <div style={tarjeta}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: 'var(--text-light)'
            }}>
                <span>{titulo}</span>
                <Icono size={22} />
            </div>
            <h2 style={{ margin: '12px 0 0', fontSize: '30px' }}>
                {cantidad}
            </h2>
        </div>
    );
}

export default function AdminInventario() {
    const permisos = usePermisosInventario();

    const {
        consultarExistencias,
        consultarAlmacenes,
        consultarMovimientos,
        consultarDrones
    } = permisos;

    const pestanas = [
        { id: 0, nombre: 'Existencias', visible: consultarExistencias },
        { id: 1, nombre: 'Almacenes', visible: consultarAlmacenes },
        { id: 2, nombre: 'Movimientos', visible: consultarMovimientos },
        { id: 3, nombre: 'Drones', visible: consultarDrones }
    ].filter(p => p.visible);

    const [modalExistencia, setModalExistencia] = useState(false);
    const [modalMovimiento, setModalMovimiento] = useState(null);
    const [historialId, setHistorialId] = useState(null);

    function almacenPermiteOperaciones(item) {
        if (!consultarAlmacenes) return true;

        return almacenes.some(
            a => String(a.id) === String(item.almacen)
                && a.activo === true
        );
    }


    const [modalAlmacen, setModalAlmacen] = useState(null);
    const [mensaje, setMensaje] = useState('');
    const [inventarios, setInventarios] = useState([]);
    const [almacenes, setAlmacenes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState('');
    const [recarga, setRecarga] = useState(0);
    const [tabSeleccionada, setActiveTab] = useState(0);

    const activeTab = pestanas.some(p => p.id === tabSeleccionada)
        ? tabSeleccionada
        : pestanas[0]?.id ?? -1;
    const [busqueda, setBusqueda] = useState('');
    const [almacen, setAlmacen] = useState('ALL');
    const [estado, setEstado] = useState('ALL');

    useEffect(() => {
        const controller = new AbortController();

        async function cargar() {
            setCargando(true);
            setError('');

            try {
                const [stock, bodegas] = await Promise.all([
                    consultarExistencias
                        ? cargarLista(listarInventarios, controller.signal)
                        : Promise.resolve([]),
                    consultarAlmacenes
                        ? cargarLista(listarAlmacenes, controller.signal)
                        : Promise.resolve([])
                ]);

                if (controller.signal.aborted) return;

                setInventarios(stock);
                setAlmacenes(bodegas);

            } catch (err) {
                if (controller.signal.aborted) return;

                setError(
                    err.response?.status === 403
                        ? 'No tienes permiso para consultar inventario.'
                        : 'No fue posible cargar el inventario.'
                );
            } finally {
                if (!controller.signal.aborted) setCargando(false);
            }
        }

        cargar();
        return () => controller.abort();

    }, [recarga, consultarExistencias, consultarAlmacenes]);

    const filtrados = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();

        return inventarios.filter(item => {
            const coincide = [
                item.producto,
                item.sku,
                item.almacen_nombre
            ].join(' ').toLowerCase().includes(texto);

            const coincideAlmacen =
                almacen === 'ALL' ||
                String(item.almacen) === almacen;

            const coincideEstado =
                estado === 'ALL' ||
                (estado === 'DISPONIBLE' && item.cantidad_disponible > 0) ||
                (estado === 'AGOTADO' && item.cantidad_disponible === 0);

            return coincide && coincideAlmacen && coincideEstado;
        });
    }, [inventarios, busqueda, almacen, estado]);

    const disponibles = inventarios.reduce(
        (total, item) => total + item.cantidad_disponible, 0
    );

    const reservadas = inventarios.reduce(
        (total, item) => total + item.cantidad_reservada, 0
    );

    const mostrarCantidad = valor => cargando || error ? '—' : valor;

    return (
        <section style={{
            padding: '32px',
            width: '100%',
            boxSizing: 'border-box',
            color: 'var(--color-dark)',
            minHeight: '65vh'
        }}>
            <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
                marginBottom: '24px'
            }}>
                <div>
                    <h1>Gestión de inventario</h1>
                    <p style={{ color: 'var(--text-light)' }}>
                        Administración de existencias y almacenes.
                    </p>
                </div>

                <Button
                    variant="outline-dark"
                    disabled={cargando}
                    onClick={() => setRecarga(n => n + 1)}
                >
                    <RefreshCw size={16} /> Actualizar
                </Button>
            </div>

            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: '16px',
                marginBottom: '28px'
            }}>
                {consultarExistencias && (<Indicador titulo="Registros de inventario"
                    cantidad={mostrarCantidad(inventarios.length)}
                    icono={Package} />)}

                {consultarExistencias && (<Indicador titulo="Unidades disponibles"
                    cantidad={mostrarCantidad(disponibles)}
                    icono={Boxes} />)}

                {consultarExistencias && (<Indicador titulo="Unidades reservadas"
                    cantidad={mostrarCantidad(reservadas)}
                    icono={ClipboardList} />)}

                {consultarAlmacenes && (<Indicador titulo="Almacenes activos"
                    cantidad={mostrarCantidad(almacenes.filter(a => a.activo).length)}
                    icono={Warehouse} />)}
            </div>

            <Tabs
                tabs={pestanas.map(p => p.nombre)}
                activeTab={pestanas.findIndex(p => p.id === activeTab)}
                onChange={indice => {
                    setActiveTab(pestanas[indice].id);
                    setHistorialId(null);
                }}
            />

            {activeTab === 1 && permisos.registrarAlmacenes && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: '24px'
                }}>
                    <Button
                        variant="primary"
                        onClick={() => {
                            setMensaje('');
                            setModalAlmacen({ almacen: null });
                        }}
                    >
                        + Registrar almacén
                    </Button>
                </div>
            )}

            {mensaje && (
                <p role="status" style={{ color: '#04bfa6' }}>
                    {mensaje}
                </p>
            )}

            {activeTab === 0 && permisos.registrarExistencias && (
                <div style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: '24px'
                }}>
                    <Button
                        variant="primary"
                        disabled={cargando || Boolean(error)}
                        onClick={() => {
                            setMensaje('');
                            setModalExistencia(true);
                        }}
                    >
                        + Registrar existencia
                    </Button>
                </div>
            )}

            {activeTab === 0 && (
                <div style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '16px',
                    margin: '24px 0'
                }}>
                    <div style={{ flex: 1, minWidth: '220px' }}>
                        <SearchBar
                            placeholder="Buscar producto o SKU..."
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                        />
                    </div>

                    <Select
                        value={almacen}
                        onChange={e => setAlmacen(e.target.value)}
                        options={[
                            { value: 'ALL', label: 'Todos los almacenes' },
                            ...almacenes.map(a => ({
                                value: String(a.id),
                                label: a.nombre
                            }))
                        ]}
                    />

                    <Select
                        value={estado}
                        onChange={e => setEstado(e.target.value)}
                        options={[
                            { value: 'ALL', label: 'Todas las existencias' },
                            { value: 'DISPONIBLE', label: 'Disponibles' },
                            { value: 'AGOTADO', label: 'Agotados' }
                        ]}
                    />
                </div>
            )}

            {error && (
                <p role="alert" style={{ color: '#dc2626' }}>
                    {error}
                </p>
            )}

            {(activeTab === 0 || activeTab === 1) && (
            <div style={{
                ...tarjeta,
                padding: 0,
                overflowX: 'auto',
                marginTop: '24px'
            }}>
                {cargando ? (
                    <p style={{ padding: '24px' }}>Cargando inventario...</p>
                ) : error ? (
                    <p style={{ padding: '24px' }}>Información no disponible.</p>
                ) : activeTab === 0 ? (
                    <table style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        minWidth: '850px'
                    }}>
                        <thead style={{ backgroundColor: 'var(--bg-color)' }}>
                            <tr>
                                {[
                                    'Producto', 'SKU', 'Almacén',
                                    'Ubicación', 'Disponible', 'Reservado',
                                    'Total', 'Estado'
                                ].map(t => <th key={t} style={celda}>{t}</th>)}
                            <th style={celda}>Acciones</th>
</tr>
                        </thead>
                        <tbody>
                            {filtrados.map(item => (
                                <tr key={item.id}>
                                    <td style={celda}><strong>{item.producto}</strong></td>
                                    <td style={celda}>{item.sku}</td>
                                    <td style={celda}>{item.almacen_nombre}</td>
                                    <td style={celda}>{item.ubicacion_pasillo || '—'}</td>
                                    <td style={celda}>{item.cantidad_disponible}</td>
                                    <td style={celda}>{item.cantidad_reservada}</td>
                                    <td style={celda}>{item.cantidad_total}</td>
                                    <td style={celda}>
                                        <Badge
                                            text={item.cantidad_disponible > 0 ? 'Disponible' : 'Agotado'}
                                            color={item.cantidad_disponible > 0 ? 'success' : 'danger'}
                                        />
                                    </td>

    <td style={celda}>
        <div style={{
            display: 'flex',
            gap: '8px',
            flexWrap: 'wrap'
        }}>
            {permisos.registrarEntradas && (<Button
                size="sm"
                variant="primary"
                disabled={!almacenPermiteOperaciones(item)}
                onClick={() => setModalMovimiento({
                    inventario: item,
                    tipo: 'entrada'
                })}
            >
                Entrada
            </Button>)}

            {permisos.ajustarInventario && (<Button
                size="sm"
                variant="outline-dark"
                disabled={!almacenPermiteOperaciones(item)}
                onClick={() => setModalMovimiento({
                    inventario: item,
                    tipo: 'ajuste'
                })}
            >
                Ajustar
            </Button>)}

            {permisos.consultarMovimientos && (<Button
                size="sm"
                variant="outline-dark"
                onClick={() => {
                    setHistorialId(item.id);
                    setActiveTab(2);
                }}
            >
                Historial
            </Button>)}
        </div>
    </td>
</tr>
                            ))}

                            {filtrados.length === 0 && (
                                <tr>
                                    <td colSpan={9} style={celda}>
                                        No se encontraron existencias.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                ) : (
                    <table style={{
                        width: '100%',
                        borderCollapse: 'collapse'
                    }}>
                        <thead>
                            <tr>
                                {['ID', 'Almacén', 'Dirección', 'Estado', 'Acciones'].map(t =>
                                    <th key={t} style={celda}>{t}</th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {almacenes.map(a => (
                                <tr key={a.id}>
                                    <td style={celda}>{a.id}</td>
                                    <td style={celda}>{a.nombre}</td>
                                    <td style={celda}>{a.direccion}</td>
                                    <td style={celda}>
                                        <Badge
                                            text={a.activo ? 'Activo' : 'Inactivo'}
                                            color={a.activo ? 'success' : 'warning'}
                                        />
                                    </td>
                                    <td style={celda}>
                                        {permisos.editarAlmacenes && (<Button
                                            variant="outline-dark"
                                            size="sm"
                                            onClick={() => {
                                                setMensaje('');
                                                setModalAlmacen({ almacen: a });
                                            }}
                                        >
                                            Editar
                                        </Button>)}
                                    </td>
                                </tr>
                            ))}

                            {almacenes.length === 0 && (
                                <tr>
                                    <td colSpan={5} style={celda}>
                                        No hay almacenes registrados.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                )}
            </div>
            )}
            {activeTab === 2 && consultarMovimientos && (
                <>
                    {historialId !== null && (
                        <Button
                            variant="outline-dark"
                            onClick={() => setHistorialId(null)}
                        >
                            Ver todos los movimientos
                        </Button>
                    )}

                    <Kardex
                        inventarios={inventarios}
                        inventarioId={historialId}
                    />
                </>
            )}

            {activeTab === 3 && consultarDrones && (
                <GestionDrones puedeEditar={permisos.cambiarEstadoDrones} />
            )}

            {modalMovimiento && (
                modalMovimiento.tipo === 'entrada'
                    ? permisos.registrarEntradas
                    : permisos.ajustarInventario
            ) && (
                <MovimientoModal
                    inventario={modalMovimiento.inventario}
                    tipo={modalMovimiento.tipo}
                    onClose={() => setModalMovimiento(null)}
                    onGuardado={() => {
                        setModalMovimiento(null);
                        setMensaje('Movimiento registrado correctamente.');
                        setRecarga(n => n + 1);
                    }}
                />
            )}

            {modalExistencia && permisos.registrarExistencias && (
                <ExistenciaModal
                    almacenes={almacenes}
                    onClose={() => setModalExistencia(false)}
                    onGuardado={() => {
                        setModalExistencia(false);
                        setMensaje('Existencia registrada correctamente.');
                        setRecarga(n => n + 1);
                    }}
                />
            )}

            {modalAlmacen && (
                modalAlmacen.almacen
                    ? permisos.editarAlmacenes
                    : permisos.registrarAlmacenes
            ) && (
                <AlmacenModal
                    almacen={modalAlmacen.almacen}
                    onClose={() => setModalAlmacen(null)}
                    onGuardado={() => {
                        setModalAlmacen(null);
                        setMensaje('Almacén guardado correctamente.');
                        setRecarga(n => n + 1);
                    }}
                />
            )}
        </section>
    );
}
