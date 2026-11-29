import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ShieldAlert, Drone, Search } from 'lucide-react';

import { Button, Loader, Alert, Modal, SearchBar, Select } from '../../components/ui';
import { ProductCard } from '../../components/domain/Card';
import CheckoutComprarAhora from '../../components/cliente/CheckoutComprarAhora';
import { getProductos } from '../../api/droneService';

const formatPrice = (precioDesde) =>
    precioDesde
        ? `L ${Number(precioDesde).toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
          })}`
        : 'Consultar';

export const ClienteDrones = () => {
    const navigate = useNavigate();
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

    const [selectedDrone, setSelectedDrone] = useState(null);
    const [catalogo, setCatalogo] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);

    const [searchTerm, setSearchTerm] = useState('');
    const [categoriaFilter, setCategoriaFilter] = useState('ALL');

    const [showSolicitudModal, setShowSolicitudModal] = useState(false);
    const [solicitudData, setSolicitudData] = useState({
        numero_licencia_aeronautica: '',
        tipo_certificacion: ''
    });
    const [solicitudError, setSolicitudError] = useState(null);
    const [solicitudEnviada, setSolicitudEnviada] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const dataCatalog = await getProductos();
                const lista = Array.isArray(dataCatalog) ? dataCatalog : dataCatalog.results || [];
                const catalogAdapted = lista
                    .filter(item => item.tipo_producto === 'ARTICULO')
                    .map(dron => ({
                        id: dron.id,
                        name: dron.nombre,
                        label: 'Equipo',
                        category: dron.marca || dron.categoria || 'Dron',
                        icon: Drone,
                        image: dron.imagen_principal,
                        price: formatPrice(dron.precio_desde),
                        description: dron.descripcion || 'Sin descripción disponible.',
                        destacado: dron.es_destacado,
                        peso_kg: dron.peso_kg ? parseFloat(dron.peso_kg) : null,
                        raw: dron,
                    }));
                setCatalogo(catalogAdapted);
            } catch {
                setErrorMsg('No pudimos cargar el catálogo de drones.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [API_URL]);

    const categoriasDisponibles = useMemo(() => {
        const cats = [...new Set(catalogo.map(d => d.category))];
        return [{ value: 'ALL', label: 'Todas las categorías' }, ...cats.map(c => ({ value: c, label: c }))];
    }, [catalogo]);

    const dronesFiltrados = useMemo(() => {
        return catalogo.filter(dron => {
            const coincideTexto = dron.name.toLowerCase().includes(searchTerm.toLowerCase());
            const coincideCategoria = categoriaFilter === 'ALL' || dron.category === categoriaFilter;
            return coincideTexto && coincideCategoria;
        });
    }, [catalogo, searchTerm, categoriaFilter]);

    const handleComprar = (drone) => {
        if (drone.peso_kg && drone.peso_kg > 2.5) {
            setShowSolicitudModal(true);
        } else {
            setSelectedDrone(drone);
        }
    };

    const handleSolicitudChange = (e) => {
        setSolicitudData({ ...solicitudData, [e.target.name]: e.target.value });
    };

    const handleSolicitudSubmit = async (e) => {
        e.preventDefault();
        setSolicitudError(null);
        try {
            const token = localStorage.getItem('access_token');
            const res = await fetch(`${API_URL}/auth/solicitar-piloto/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(solicitudData)
            });

            const textResponse = await res.text();
            let data;
            try {
                data = JSON.parse(textResponse);
            } catch {
                throw new Error('Error en el servidor. Verifica la consola del backend (Posible error 404 o 500).');
            }

            if (!res.ok) {
                throw new Error(data.detail || 'Error al enviar la solicitud.');
            }

            setSolicitudEnviada(true);
            setTimeout(() => {
                setShowSolicitudModal(false);
                setSolicitudEnviada(false);
                setSolicitudData({ numero_licencia_aeronautica: '', tipo_certificacion: '' });
            }, 2500);
        } catch (err) {
            setSolicitudError(err.message);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <Loader text="Cargando catálogo de drones..." />
            </div>
        );
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingBottom: '40px' }}>
            
            {errorMsg && (
                <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
            )}

            {!selectedDrone ? (
                <>
                    {/* Encabezado compacto */}
                    <div>
                        <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>Catálogo de Drones</h1>
                        <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '2px' }}>
                            Explora nuestra flota y adquiere el equipo ideal para tus operaciones.
                        </p>
                    </div>

                    {/* Banner de Piloto Certificado */}
                    <div style={{
                        background: 'linear-gradient(90deg, rgba(4, 201, 166, 0.08) 0%, rgba(4, 201, 166, 0.02) 100%)',
                        border: '1px solid rgba(4, 201, 166, 0.3)',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div style={{ background: 'var(--color-primary)', padding: '8px', borderRadius: '50%', color: 'white', display: 'flex', flexShrink: 0 }}>
                                <ShieldAlert size={18} />
                            </div>
                            <div>
                                <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '14px', fontWeight: '700' }}>
                                    ¿Necesitas un dron de más de 2.5 kg?
                                </h3>
                                <p style={{ margin: '2px 0 0', color: 'var(--text-light)', fontSize: '12px', maxWidth: '600px' }}>
                                    Por regulación de la AHAC, necesitas ser Piloto Certificado. Sube tu licencia para habilitar la compra.
                                </p>
                            </div>
                        </div>
                        
                        {/* Botón usando el componente UI con size="sm" y variant="outline-dark" */}
                        <Button 
                            variant="outline-dark" 
                            size="sm" 
                            onClick={() => setShowSolicitudModal(true)}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap', fontSize: '13px' }}
                        >
                            <Award size={16} /> Cambiar a Piloto
                        </Button>
                    </div>

                    {/* Barra de búsqueda y filtros */}
                    <div style={{
                        background: 'var(--white)',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        border: '1px solid var(--light-gray)',
                        display: 'flex',
                        gap: '12px',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        boxShadow: '0 2px 10px rgba(0,0,0,0.02)'
                    }}>
                        <div style={{ flex: '1 1 250px', minWidth: '200px' }}>
                            <SearchBar
                                placeholder="Buscar dron por nombre..."
                                value={searchTerm}
                                onChange={e => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div style={{ flex: '1 1 200px', maxWidth: '300px' }}>
                            <Select
                                options={categoriasDisponibles}
                                value={categoriaFilter}
                                onChange={e => setCategoriaFilter(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Grilla de Productos */}
                    {dronesFiltrados.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px', alignItems: 'stretch', marginTop: '8px' }}>
                            {dronesFiltrados.map(dron => (
                                <div key={dron.id} style={{ display: 'flex', flexDirection: 'column' }}>
                                    <ProductCard
                                        product={dron}
                                        onCotizar={() => handleComprar(dron)}
                                        buttonLabel="Comprar Ahora"
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '40px 20px', background: 'var(--white)', borderRadius: '10px', border: '1px dashed var(--light-gray)', marginTop: '8px' }}>
                            <Search size={32} style={{ color: 'var(--light-gray)', marginBottom: '12px' }} />
                            <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '16px' }}>No se encontraron drones</h3>
                            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '6px' }}>
                                Intenta ajustar tu búsqueda o cambiar la categoría.
                            </p>
                        </div>
                    )}
                </>
            ) : (
                <CheckoutComprarAhora
                    producto={selectedDrone.raw || selectedDrone}
                    onBack={() => setSelectedDrone(null)}
                    onSeguir={() => navigate('/cliente/pedidos')}
                />
            )}

            {/* Modal de Piloto */}
            <Modal
                isOpen={showSolicitudModal}
                onClose={() => {
                    setShowSolicitudModal(false);
                    setSolicitudError(null);
                    setSolicitudEnviada(false);
                }}
                title="Solicitar cambio a Piloto"
            >
                {solicitudEnviada ? (
                    <div style={{ padding: '20px 0', textAlign: 'center' }}>
                        <div style={{ background: 'var(--color-success)', color: 'white', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
                            <Award size={30} />
                        </div>
                        <h3 style={{ color: 'var(--color-dark)' }}>¡Solicitud Enviada!</h3>
                        <p style={{ color: 'var(--text-light)' }}>El administrador revisará tu caso y actualizará tu cuenta pronto.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSolicitudSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        <p style={{ color: 'var(--text-light)', fontSize: '14px', lineHeight: '1.5' }}>
                            Este dron supera los 2.5 kg. Para comprarlo necesitas ser piloto certificado. Completa el formulario para solicitar el cambio de rol.
                        </p>

                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px', color: 'var(--color-dark)' }}>
                                Número de licencia aeronáutica *
                            </label>
                            <input
                                type="text"
                                name="numero_licencia_aeronautica"
                                value={solicitudData.numero_licencia_aeronautica}
                                onChange={handleSolicitudChange}
                                required
                                style={{ width: '100%', padding: '12px', border: '1px solid var(--light-gray)', borderRadius: '6px', fontSize: '14px' }}
                                placeholder="Ej. LIC-12345"
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold', fontSize: '14px', color: 'var(--color-dark)' }}>
                                Tipo de certificación
                            </label>
                            <input
                                type="text"
                                name="tipo_certificacion"
                                value={solicitudData.tipo_certificacion}
                                onChange={handleSolicitudChange}
                                style={{ width: '100%', padding: '12px', border: '1px solid var(--light-gray)', borderRadius: '6px', fontSize: '14px' }}
                                placeholder="Ej. Piloto Avanzado"
                            />
                        </div>

                        {solicitudError && (
                            <div style={{ padding: '10px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '6px', fontSize: '14px' }}>
                                {solicitudError}
                            </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '10px' }}>
                            <Button
                                variant="outline-dark"
                                type="button"
                                onClick={() => setShowSolicitudModal(false)}
                            >
                                Cancelar
                            </Button>
                            <Button variant="primary" type="submit">
                                Enviar solicitud
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </div>
    );
};