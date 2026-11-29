import { useState, useEffect } from 'react';
import { Zap, Tag, Wrench, UserCheck, Shield } from 'lucide-react';
import { Tabs, Loader, Alert } from '../../components/ui';
import { ServiceCard } from '../../components/domain/Card';
import CheckoutComprarAhora from '../../components/cliente/CheckoutComprarAhora';
import MisSuscripciones from '../../components/cliente/MisSuscripciones';
import { getProductos } from '../../api/droneService';

const formatPrice = (precioDesde) =>
    precioDesde
        ? `L ${Number(precioDesde).toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
          })}`
        : 'Consultar';

export const ClienteSuscripciones = () => {
    const [activeTab, setActiveTab] = useState('mis-suscripciones');
    const [userHasInteracted, setUserHasInteracted] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState(null);
    const [servicios, setServicios] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState(null);
    
    // Iniciamos asumiendo que no hay suscripciones
    const [misSuscripcionesVacia, setMisSuscripcionesVacia] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getProductos();
                const lista = Array.isArray(data) ? data : data.results || [];
                const serviciosData = lista.filter(item => item.tipo_producto === 'SUSCRIPCION');

                const adaptedServicios = serviciosData.map((item, idx) => {
                    let Icono = idx % 2 === 0 ? Shield : Zap;
                    const cat = item.categoria || 'generales';

                    if (cat === 'descuentos-drones') Icono = Tag;
                    if (cat === 'asistencia-tecnica') Icono = Wrench;
                    if (cat === 'contratacion-piloto') Icono = UserCheck;

                    const defaultFeatures = [
                        "Soporte técnico especializado",
                        "Acceso a plataforma web",
                        "Reportes analíticos"
                    ];

                    let featuresArray;
                    if (Array.isArray(item.caracteristicas) && item.caracteristicas.length > 0) featuresArray = item.caracteristicas;
                    else if (Array.isArray(item.features) && item.features.length > 0) featuresArray = item.features;
                    else if (Array.isArray(item.especificaciones) && item.especificaciones.length > 0) {
                        featuresArray = item.especificaciones.map(e => e.clave_espec);
                    } else featuresArray = defaultFeatures;

                    let period = '/mes';
                    if (item.suscripcion?.periodo_facturacion_dias === 90) period = '/trimestre';
                    if (item.suscripcion?.periodo_facturacion_dias === 365) period = '/año';
                    if (item.periodo) period = item.periodo;

                    return {
                        id: item.id,
                        categoria: cat,
                        number: String(idx + 1).padStart(2, '0'),
                        icon: Icono,
                        title: item.nombre || item.name || 'Plan sin nombre',
                        description: item.descripcion || item.description || 'Plan de servicios aéreos diseñado para potenciar tu operación.',
                        price: formatPrice(item.precio_desde),
                        period,
                        destacado: item.es_destacado === true || item.destacado === true || item.es_nuevo === true,
                        features: featuresArray,
                        raw: item,
                    };
                });

                setServicios(adaptedServicios);
            } catch (error) {
                console.error('Error al cargar planes:', error);
                setErrorMsg('No pudimos cargar los planes de suscripción.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
                <Loader text="Cargando planes..." />
            </div>
        );
    }

    const hayPlanes = servicios.length > 0;

    let tabsVisibles = ['mis-suscripciones', 'planes'];
    let labelsVisibles = ['Mis Suscripciones', 'Planes'];

    // Si no hay suscripciones pero hay planes, reordenamos las pestañas
    if (misSuscripcionesVacia === true && hayPlanes) {
        tabsVisibles = ['planes', 'mis-suscripciones'];
        labelsVisibles = ['Planes', 'Mis Suscripciones'];
    }

    // Derivamos la pestaña por defecto sin usar useEffect
    const defaultTab = (misSuscripcionesVacia === true && hayPlanes) ? 'planes' : 'mis-suscripciones';
    const tabActual = userHasInteracted ? activeTab : defaultTab;
    const tabEfectiva = tabsVisibles.includes(tabActual) ? tabActual : defaultTab;

    const seleccionarPlan = (plan) => {
        setSelectedPlan({
            ...plan.raw,
            id: plan.id,
            nombre: plan.title,
            descripcion: plan.description,
            precio: plan.price,
            precio_desde: plan.raw?.precio_desde,
            periodo: plan.period,
            desc: plan.description,
            categoria: plan.categoria,
            destacado: plan.destacado,
            features: plan.features,
            icon: plan.icon,
        });
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

            {errorMsg && (
                <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />
            )}

            <div>
                <h1 style={{ margin: 0, fontSize: '24px', color: 'var(--color-dark)', fontWeight: '800' }}>Gestión de Suscripciones</h1>
                <p style={{ color: 'var(--text-light)', fontSize: '14px', marginTop: '5px' }}>Administra tu plan operativo y servicios adicionales.</p>
            </div>

            {selectedPlan ? (
                <CheckoutComprarAhora
                    producto={selectedPlan}
                    onBack={() => setSelectedPlan(null)}
                    textoVolver="Volver a los planes"
                    textoSeguir="Ver mis suscripciones"
                    onSeguir={() => {
                        setSelectedPlan(null);
                        setUserHasInteracted(true);
                        setActiveTab('mis-suscripciones');
                    }}
                />
            ) : (
                <>
                    <div style={{ padding: '10px 20px 20px 20px', background: 'var(--bg-color)', display: 'flex' }}>
                        <Tabs
                            tabs={labelsVisibles}
                            activeTab={tabsVisibles.indexOf(tabEfectiva)}
                            onChange={(idx) => {
                                setUserHasInteracted(true);
                                setActiveTab(tabsVisibles[idx]);
                            }}
                        />
                    </div>

                    {tabEfectiva === 'mis-suscripciones' ? (
                        <MisSuscripciones
                            onVerPlanes={() => {
                                setUserHasInteracted(true);
                                setActiveTab('planes');
                            }}
                            onStatusChange={setMisSuscripcionesVacia}
                        />
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, 260px)', justifyContent: 'center', gap: '20px' }}>
                            {servicios.length > 0 ? (
                                servicios.map((plan) => (
                                    <div key={plan.id} style={{ width: '260px' }}>
                                        <ServiceCard
                                            service={plan}
                                            onSuscribir={() => seleccionarPlan(plan)}
                                        />
                                    </div>
                                ))
                            ) : (
                                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px', color: 'var(--text-light)' }}>
                                    No hay planes disponibles en este momento.
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    );
};