import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, ShieldAlert } from 'lucide-react';

import { Button, Loader, Alert, Modal, SearchBar, Select } from '../../components/ui';
import { ItemProductCard } from '../../components/domain/ItemCard';
import CheckoutComprarAhora from '../../components/cliente/CheckoutComprarAhora';
import { getProductos } from '../../api/droneService';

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
                const catalogAdapted = dataCatalog
                    .filter(item => item.tipo_producto === 'ARTICULO')
                    .map(dron => ({
                        id: dron.id,
                        nombre: dron.nombre,
                        precio: dron.precio_desde ? Number(dron.precio_desde).toLocaleString('en-US') : 'Consultar',
                        desc: dron.descripcion || 'Sin descripción.',
                        categoria: dron.marca || 'General',
                        destacado: dron.es_nuevo || false,
                        rating: dron.rating || 5,
                        imagen: dron.imagen_principal || null,
                        peso_kg: dron.peso_kg ? parseFloat(dron.peso_kg) : null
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
        const cats = [...new Set(catalogo.map(d => d.categoria))];
        return [{ value: 'ALL', label: 'Todas las categorías' }, ...cats.map(c => ({ value: c, label: c }))];
    }, [catalogo]);

    const dronesFiltrados = useMemo(() => {
        return catalogo.filter(dron => {
            const coincideTexto = dron.nombre.toLowerCase().includes(searchTerm.toLowerCase());
            const coincideCategoria = categoriaFilter === 'ALL' || dron.categoria === categoriaFilter;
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', paddingBottom: '40px' }}>
            
            {errorMsg && (
                <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
            )}

            {!selectedDrone ? (
                <>
                    <div style={{ 
                        background: 'var(--white)', 
                        padding: '30px', 
                        borderRadius: '12px', 
                        border: '1px solid var(--light-gray)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '20px',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.03)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
                            <div>
                                <h1 style={{ margin: 0, fontSize: '28px', color: 'var(--color-dark)', fontWeight: '800' }}>Catálogo de Drones</h1>
                                <p style={{ color: 'var(--text-light)', fontSize: '15px', marginTop: '8px' }}>Explora nuestra flota y adquiere el equipo ideal para tus operaciones.</p>
                            </div>
                        </div>

                        <div style={{
                            background: 'rgba(4, 201, 166, 0.1)',
                            border: '1px dashed var(--color-primary)',
                            padding: '20px',
                            borderRadius: '10px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '15px'
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                <div style={{ background: 'var(--color-primary)', padding: '12px', borderRadius: '50%', color: 'white' }}>
                                    <ShieldAlert size={28} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, color: 'var(--color-dark)', fontSize: '18px' }}>¿Necesitas un dron de más de 2.5 kg?</h3>
                                    <p style={{ margin: '5px 0 0', color: 'var(--text-light)', fontSize: '14px' }}>
                                        Por regulación de la AHAC, necesitas ser Piloto Certificado. Sube tu licencia para habilitar tu cuenta.
                                    </p>
                                </div>
                            </div>
                            <Button 
                                variant="primary" 
                                style={{ padding: '12px 24px', fontSize: '16px', fontWeight: 'bold' }}
                                onClick={() => setShowSolicitudModal(true)}
                            >
                                <Award size={20} style={{ marginRight: '8px' }} /> Cambiar a Piloto
                            </Button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <div style={{ flex: 1, minWidth: '250px', maxWidth: '400px' }}>
                            <SearchBar 
                                placeholder="Buscar dron por nombre..." 
                                value={searchTerm} 
                                onChange={e => setSearchTerm(e.target.value)} 
                            />
                        </div>
                        <div style={{ flex: 1, minWidth: '200px', maxWidth: '300px' }}>
                            <Select 
                                options={categoriasDisponibles}
                                value={categoriaFilter}
                                onChange={e => setCategoriaFilter(e.target.value)}
                            />
                        </div>
                    </div>

                    {dronesFiltrados.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
                            {dronesFiltrados.map(dron => (
                                <div key={dron.id} style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                                    <ItemProductCard
                                        item={dron}
                                        mode="catalog"
                                        onAction={() => handleComprar(dron)}
                                        actionText="Comprar Ahora"
                                    />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                            No se encontraron drones que coincidan con tu búsqueda.
                        </div>
                    )}
                </>
            ) : (
                <CheckoutComprarAhora
                    producto={selectedDrone}
                    onBack={() => setSelectedDrone(null)}
                    onSeguir={() => navigate('/cliente/pedidos')}
                />
            )}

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