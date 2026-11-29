import { useState, useEffect } from "react";
import { Check, Info, X, Cpu, Layers, ListChecks, ShieldCheck, Tag, Copy, Image as ImageIcon } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { Button } from "../ui/Button";
import { getProducto } from "../../api/droneService";
import { useTheme } from '../../context/useTheme';

const formatearPrecio = (precio) => {
    const num = Number(precio);
    if (isNaN(num)) return precio;
    return `L ${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const FilaDetalle = ({ label, valor }) => {
    if (valor === null || valor === undefined || valor === '') return null;
    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
                padding: '9px 11px',
                background: 'var(--white)',
                border: '1px solid var(--light-gray)',
                borderRadius: '8px',
            }}
        >
            <span style={{ color: 'var(--text-light)', fontSize: '10px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                {label}
            </span>
            <span style={{ color: 'var(--color-dark)', fontSize: '13px', fontWeight: '700' }}>
                {valor}
            </span>
        </div>
    );
};

const InfoSectionCard = ({ title, icon: Icon, children }) => (
    <section
        style={{
            background: 'var(--bg-color)',
            border: '1px solid var(--light-gray)',
            borderRadius: '10px',
            padding: '12px 14px',
            marginBottom: '12px',
        }}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            {Icon && (
                <div
                    style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '6px',
                        background: 'rgba(4, 201, 166, 0.12)',
                        color: 'var(--color-primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Icon size={13} />
                </div>
            )}
            <h4
                style={{
                    color: 'var(--color-dark)',
                    fontSize: '11px',
                    margin: 0,
                    textTransform: 'uppercase',
                    letterSpacing: '0.8px',
                    fontWeight: '800',
                }}
            >
                {title}
            </h4>
        </div>
        {children}
    </section>
);

const GridDos = ({ children }) => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '8px' }}>
        {children}
    </div>
);

const PlaceholderCamera = () => {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    const colors = isLight
        ? { bg: '#f7f8fa', line: '#9ca8b8', text: '#8993a4', border: '#e6eaef' }
        : { bg: '#2c365e', line: '#8b94b8', text: '#b0b8d0', border: '#3d4874' };

    return (
        <div
            style={{
                width: '100%',
                height: '100%',
                background: colors.bg,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '14px',
                position: 'relative',
                overflow: 'hidden',
            }}
        >
            <div
                style={{
                    position: 'relative',
                    width: '118px',
                    height: '83px',
                    color: colors.line,
                }}
            >
                <div
                    style={{
                        position: 'absolute',
                        bottom: '67px',
                        left: '17px',
                        width: '32px',
                        height: '15px',
                        background: colors.bg,
                        border: `1.5px solid ${colors.line}`,
                        borderBottom: 'none',
                        borderRadius: '5px 5px 0 0',
                        zIndex: 2,
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        bottom: '67px',
                        left: '88px',
                        width: '15px',
                        height: '6px',
                        background: colors.bg,
                        border: `1.5px solid ${colors.line}`,
                        borderBottom: 'none',
                        borderRadius: '3px 3px 0 0',
                        zIndex: 2,
                    }}
                />
                <div
                    style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        width: '118px',
                        height: '67px',
                        background: colors.bg,
                        border: `1.5px solid ${colors.line}`,
                        borderRadius: '10px',
                    }}
                >
                    <div
                        style={{
                            position: 'absolute',
                            top: '10px',
                            left: '59px',
                            width: '7px',
                            height: '7px',
                            border: `1.5px solid ${colors.line}`,
                            borderRadius: '50%',
                            background: colors.bg,
                        }}
                    />
                    <div
                        style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            width: '45px',
                            height: '45px',
                            margin: '-22.5px 0 0 -22.5px',
                            border: `1.5px solid ${colors.line}`,
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <div
                            style={{
                                width: '27px',
                                height: '27px',
                                border: `1.5px solid ${colors.line}`,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <div
                                style={{
                                    width: '13px',
                                    height: '13px',
                                    borderRadius: '50%',
                                    background:
                                        'radial-gradient(circle at 32% 30%, #7ee8ff 0%, #2dd2f6 55%, #0e9fc2 100%)',
                                    position: 'relative',
                                }}
                            >
                                <div
                                    style={{
                                        position: 'absolute',
                                        top: '2px',
                                        left: '3px',
                                        width: '3px',
                                        height: '3px',
                                        borderRadius: '50%',
                                        background: 'rgba(255, 255, 255, 0.75)',
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <span
                style={{
                    fontSize: '10px',
                    fontWeight: '500',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: colors.text,
                }}
            >
                Sin vista previa
            </span>
        </div>
    );
};

const DetalleContenido = ({ detalle }) => {
    const [copiadoKey, setCopiadoKey] = useState(null);
    const [imagenActiva, setImagenActiva] = useState(0);

    const copiarTexto = async (texto, clave) => {
        if (!texto) return;
        try {
            await navigator.clipboard.writeText(texto);
            setCopiadoKey(clave);
            setTimeout(() => setCopiadoKey(null), 1500);
        } catch (error) {
            console.error(error);
        }
    };

    const copyBtnStyle = (activo) => ({
        background: 'var(--bg-color)',
        border: `1px solid ${activo ? 'var(--color-primary)' : 'var(--light-gray)'}`,
        color: activo ? 'var(--color-primary)' : 'var(--text-light)',
        padding: '4px 6px',
        borderRadius: '6px',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        transition: 'all 0.2s ease',
    });

    const especificaciones = detalle.especificaciones || [];
    const articulo = detalle.articulo;
    const variantes = detalle.variantes || [];
    const suscripcion = detalle.suscripcion;

    const imagenesFuente = detalle.imagenes?.length
        ? detalle.imagenes
        : (articulo?.imagenes || []);

    const imagenesOrdenadas = imagenesFuente.length
        ? [...imagenesFuente]
            .sort((a, b) => {
                if (a.imagen_principal !== b.imagen_principal) return a.imagen_principal ? -1 : 1;
                return (a.orden ?? 0) - (b.orden ?? 0);
            })
            .map(i => i.url_imagen)
            .filter(Boolean)
        : (detalle.imagen_principal ? [detalle.imagen_principal] : []);

    const safeImgIdx = imagenesOrdenadas.length > 0 ? imagenActiva % imagenesOrdenadas.length : 0;

    const esServicio = detalle.tipo_producto === 'SERVICIO';
    const esSuscripcion = !!suscripcion;
    const mostrarDisponibilidad = !esSuscripcion && !esServicio;

    const tieneFichaTecnica = articulo && (
        articulo.marca || articulo.modelo || articulo.peso_kg ||
        articulo.dimensiones || articulo.tiempo_vuelo_max_min || articulo.alcance_max_km
    );

    const tituloVariantes = esSuscripcion
        ? 'Planes disponibles'
        : esServicio
            ? 'Opciones de servicio'
            : 'Variantes y precios';

    return (
        <div
            style={{
                display: 'grid',
                gridTemplateColumns: imagenesOrdenadas.length > 0 ? '340px 1fr' : '1fr',
                gap: '24px',
                alignItems: 'start',
            }}
        >
            {imagenesOrdenadas.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', position: 'sticky', top: 0 }}>
                    <div
                        style={{
                            width: '100%',
                            height: '280px',
                            borderRadius: '10px',
                            overflow: 'hidden',
                            border: '1px solid var(--light-gray)',
                            background: 'var(--bg-color)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        <img
                            src={imagenesOrdenadas[safeImgIdx]}
                            alt={detalle.nombre}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    </div>

                    {imagenesOrdenadas.length > 1 && (
                        <div
                            className="modal-custom-scroll"
                            style={{
                                display: 'flex',
                                gap: '8px',
                                overflowX: 'auto',
                                paddingBottom: '6px',
                            }}
                        >
                            {imagenesOrdenadas.map((url, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setImagenActiva(idx)}
                                    style={{
                                        width: '60px',
                                        height: '48px',
                                        padding: 0,
                                        borderRadius: '6px',
                                        overflow: 'hidden',
                                        border: idx === safeImgIdx
                                            ? '2px solid var(--color-primary)'
                                            : '1px solid var(--light-gray)',
                                        background: 'var(--bg-color)',
                                        cursor: 'pointer',
                                        flexShrink: 0,
                                        opacity: idx === safeImgIdx ? 1 : 0.7,
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <img
                                        src={url}
                                        alt={`Miniatura ${idx + 1}`}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                    />
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div style={{ minWidth: 0 }}>
                <div style={{ paddingRight: '32px', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        {detalle.categoria && (
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    background: 'rgba(4, 201, 166, 0.12)',
                                    color: 'var(--color-primary)',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    padding: '3px 10px',
                                    borderRadius: '20px',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.5px',
                                }}
                            >
                                <Tag size={11} />
                                {detalle.categoria}
                            </span>
                        )}
                        {imagenesOrdenadas.length > 0 && (
                            <span
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                    background: 'var(--bg-color)',
                                    border: '1px solid var(--light-gray)',
                                    color: 'var(--text-light)',
                                    fontSize: '11px',
                                    fontWeight: '600',
                                    padding: '3px 10px',
                                    borderRadius: '20px',
                                }}
                            >
                                <ImageIcon size={11} />
                                {imagenesOrdenadas.length} {imagenesOrdenadas.length === 1 ? 'imagen' : 'imágenes'}
                            </span>
                        )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
                        <h2 style={{ color: 'var(--color-dark)', fontSize: '21px', fontWeight: '900', margin: 0 }}>
                            {detalle.nombre}
                        </h2>
                        <button
                            type="button"
                            onClick={() => copiarTexto(detalle.nombre, 'nombre')}
                            title="Copiar nombre"
                            style={copyBtnStyle(copiadoKey === 'nombre')}
                        >
                            {copiadoKey === 'nombre' ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                    </div>

                    {detalle.descripcion && (
                        <p
                            style={{
                                color: 'var(--text-light)',
                                fontSize: '13px',
                                lineHeight: '1.55',
                                margin: 0,
                            }}
                        >
                            {detalle.descripcion}
                        </p>
                    )}
                </div>

                {tieneFichaTecnica && (
                    <InfoSectionCard title="Ficha técnica" icon={Cpu}>
                        <GridDos>
                            <FilaDetalle label="Marca" valor={articulo.marca} />
                            <FilaDetalle label="Modelo" valor={articulo.modelo} />
                            <FilaDetalle label="Peso" valor={articulo.peso_kg ? `${articulo.peso_kg} kg` : null} />
                            <FilaDetalle label="Dimensiones" valor={articulo.dimensiones} />
                            <FilaDetalle label="Tiempo vuelo máx." valor={articulo.tiempo_vuelo_max_min ? `${articulo.tiempo_vuelo_max_min} min` : null} />
                            <FilaDetalle label="Alcance máx." valor={articulo.alcance_max_km ? `${articulo.alcance_max_km} km` : null} />
                        </GridDos>
                    </InfoSectionCard>
                )}

                {suscripcion && (
                    <InfoSectionCard title="Detalles de suscripción" icon={ShieldCheck}>
                        <GridDos>
                            <FilaDetalle label="Periodo" valor={`${suscripcion.periodo_facturacion_dias} días`} />
                            <FilaDetalle label="Mantenimientos" valor={suscripcion.cantidad_mantenimientos_incluidos} />
                            <FilaDetalle label="Cobertura" valor={suscripcion.nivel_cobertura} />
                            <FilaDetalle label="Renovación" valor={suscripcion.renovacion_automatica ? 'Sí' : 'No'} />
                        </GridDos>
                    </InfoSectionCard>
                )}

                {especificaciones.length > 0 && (
                    <InfoSectionCard title="Especificaciones" icon={ListChecks}>
                        <GridDos>
                            {especificaciones.map((esp, i) => (
                                <FilaDetalle key={i} label={esp.clave_espec} valor={esp.valor_espec} />
                            ))}
                        </GridDos>
                    </InfoSectionCard>
                )}

                {variantes.length > 0 && (
                    <InfoSectionCard title={tituloVariantes} icon={Layers}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {variantes.map((v) => (
                                <div
                                    key={v.id}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '10px',
                                        padding: '9px 12px',
                                        background: 'var(--white)',
                                        border: '1px solid var(--light-gray)',
                                        borderRadius: '8px',
                                        flexWrap: 'wrap',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '140px' }}>
                                        <span
                                            style={{
                                                fontFamily: 'monospace',
                                                fontSize: '12px',
                                                fontWeight: '700',
                                                color: 'var(--color-dark)',
                                                background: 'var(--bg-color)',
                                                border: '1px solid var(--light-gray)',
                                                padding: '3px 8px',
                                                borderRadius: '6px',
                                            }}
                                        >
                                            {v.sku}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => copiarTexto(v.sku, `sku-${v.id}`)}
                                            title="Copiar SKU"
                                            style={copyBtnStyle(copiadoKey === `sku-${v.id}`)}
                                        >
                                            {copiadoKey === `sku-${v.id}` ? <Check size={12} /> : <Copy size={12} />}
                                        </button>
                                        {v.atributos && v.atributos.length > 0 && (
                                            <span style={{ color: 'var(--text-light)', fontSize: '12px' }}>
                                                {v.atributos.map((a) => `${a.nombre_atributo}: ${a.valor_atributo}`).join(' · ')}
                                            </span>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ color: 'var(--color-primary)', fontWeight: '800', fontSize: '13.5px' }}>
                                            {formatearPrecio(v.precio)}
                                        </span>
                                        {mostrarDisponibilidad && (
                                            <span
                                                style={{
                                                    fontSize: '11px',
                                                    fontWeight: '700',
                                                    padding: '3px 9px',
                                                    borderRadius: '20px',
                                                    background: v.disponible ? 'rgba(39, 174, 96, 0.12)' : 'rgba(192, 57, 43, 0.12)',
                                                    color: v.disponible ? '#27ae60' : '#c0392b',
                                                }}
                                            >
                                                {v.disponible ? 'Disponible' : 'Sin stock'}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </InfoSectionCard>
                )}
            </div>
        </div>
    );
};

const InfoModal = ({ productId, onClose }) => {
    const [detalle, setDetalle] = useState(null);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        let activo = true;
        const fetchDetalle = async () => {
            try {
                const data = await getProducto(productId);
                if (activo) setDetalle(data);
            } catch {
                if (activo) setError('No se pudieron cargar los detalles del producto.');
            } finally {
                if (activo) setCargando(false);
            }
        };
        fetchDetalle();
        return () => { activo = false; };
    }, [productId]);

    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = prev; };
    }, []);

    useEffect(() => {
        const onEsc = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onEsc);
        return () => window.removeEventListener('keydown', onEsc);
    }, [onClose]);

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.6)',
                backdropFilter: 'blur(3px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '20px',
            }}
        >
            <style>{`
                .modal-custom-scroll::-webkit-scrollbar {
                    width: 6px;
                    height: 6px;
                }
                .modal-custom-scroll::-webkit-scrollbar-track {
                    background: transparent;
                    border-radius: 10px;
                }
                .modal-custom-scroll::-webkit-scrollbar-thumb {
                    background: rgba(4, 201, 166, 0.35);
                    border-radius: 10px;
                }
                .modal-custom-scroll::-webkit-scrollbar-thumb:hover {
                    background: rgba(4, 201, 166, 0.7);
                }
                .modal-custom-scroll {
                    scrollbar-width: thin;
                    scrollbar-color: rgba(4, 201, 166, 0.35) transparent;
                }
            `}</style>
            <div
                onClick={(e) => e.stopPropagation()}
                className="modal-custom-scroll"
                style={{
                    background: 'var(--white)',
                    borderRadius: '14px',
                    border: '1px solid var(--light-gray)',
                    padding: '24px 28px',
                    width: '94vw',
                    maxWidth: '1040px',
                    maxHeight: '88vh',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    boxSizing: 'border-box',
                    position: 'relative',
                    boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
                }}
            >
                <button
                    type="button"
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '18px',
                        right: '18px',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--text-light)',
                        display: 'flex',
                        padding: '4px',
                        zIndex: 1,
                    }}
                    aria-label="Cerrar"
                >
                    <X size={20} />
                </button>

                {cargando && (
                    <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-light)' }}>
                        Cargando información...
                    </div>
                )}

                {error && (
                    <div style={{ textAlign: 'center', padding: '30px 20px', color: '#c0392b' }}>
                        {error}
                    </div>
                )}

                {detalle && <DetalleContenido detalle={detalle} />}
            </div>
        </div>
    );
};

const InfoButton = ({ onClick }) => (
    <button
        type="button"
        onClick={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onClick();
        }}
        style={{
            position: 'absolute',
            top: '10px',
            right: '10px',
            background: 'rgba(255, 255, 255, 0.92)',
            backdropFilter: 'blur(6px)',
            border: '1px solid rgba(4, 201, 166, 0.35)',
            borderRadius: '8px',
            width: '30px',
            height: '30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            zIndex: 20,
            color: 'var(--color-primary)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
            transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--color-primary)';
            e.currentTarget.style.color = 'var(--white)';
            e.currentTarget.style.transform = 'scale(1.06)';
            e.currentTarget.style.boxShadow = '0 6px 16px rgba(4, 201, 166, 0.35)';
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(255, 255, 255, 0.92)';
            e.currentTarget.style.color = 'var(--color-primary)';
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.12)';
        }}
        aria-label="Ver información detallada"
        title="Ver información detallada"
    >
        <Info size={15} strokeWidth={2.4} />
    </button>
);

export const ServiceCard = ({ service, onSuscribir, buttonLabel = 'Seleccionar' }) => {
    const Icon = service.icon;
    const navigate = useNavigate();
    const [modalAbierto, setModalAbierto] = useState(false);

    return (
        <>
            <article
                style={{
                    background: "var(--white)",
                    padding: "16px 18px",
                    borderRadius: "10px",
                    border: service.destacado ? "2px solid var(--color-primary)" : "1px solid var(--light-gray)",
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                    position: "relative",
                    boxShadow: service.destacado ? "0 10px 30px rgba(4, 201, 166, 0.15)" : "0 4px 15px rgba(0,0,0,0.03)",
                    transition: "transform 0.3s ease, box-shadow 0.3s ease",
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-5px)";
                    e.currentTarget.style.boxShadow = "0 15px 35px rgba(0,0,0,0.08)";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = service.destacado ? "0 10px 30px rgba(4, 201, 166, 0.15)" : "0 4px 15px rgba(0,0,0,0.03)";
                }}
            >
                {service.id && <InfoButton onClick={() => setModalAbierto(true)} />}

                {service.destacado && (
                    <span style={{
                        position: "absolute", top: "-10px", left: "50%", transform: "translateX(-50%)",
                        background: "var(--color-primary)", color: "var(--white)",
                        padding: "2px 12px", borderRadius: "20px", fontSize: "10px", fontWeight: "bold",
                        textTransform: "uppercase", letterSpacing: "1px", zIndex: 10
                    }}>
                        Destacado
                    </span>
                )}

                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "10px",
                    paddingRight: "35px",
                }}>
                    <div style={{
                        background: "rgba(4, 201, 166, 0.1)", color: "var(--color-primary)",
                        padding: "8px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                        <Icon size={18} strokeWidth={2} />
                    </div>
                    <span style={{ color: "var(--light-gray)", fontSize: "22px", fontWeight: "900", fontFamily: "monospace" }}>
                        {service.number}
                    </span>
                </div>

                <h3 style={{ color: "var(--color-dark)", fontSize: "17px", margin: "0 0 6px 0", fontWeight: "800" }}>
                    {service.title}
                </h3>
                <p style={{ color: "var(--text-light)", fontSize: "13px", lineHeight: "1.45", margin: "0 0 12px 0" }}>
                    {service.description}
                </p>

                <div style={{ marginBottom: "12px" }}>
                    <span style={{ fontSize: "25px", fontWeight: "900", color: "var(--color-dark)" }}>
                        {service.price}
                    </span>
                    <span style={{ fontSize: "13px", color: "var(--text-light)", marginLeft: "5px" }}>
                        {service.period}
                    </span>
                </div>

                <ul style={{ listStyle: "none", padding: 0, margin: "0 0 14px 0", display: "flex", flexDirection: "column", gap: "6px", flexGrow: 1 }}>
                    {service.features.map((feature, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--color-dark)" }}>
                            <div style={{ background: "rgba(4, 201, 166, 0.15)", padding: "3px", borderRadius: "50%", display: "flex" }}>
                                <Check size={12} color="var(--color-primary)" strokeWidth={3} />
                            </div>
                            {feature}
                        </li>
                    ))}
                </ul>

                <Button
                    variant={service.destacado ? "primary" : "outline-dark"}
                    style={{ width: "100%", padding: "10px" }}
                    onClick={() => (onSuscribir ? onSuscribir() : navigate('/login'))}
                >
                    {buttonLabel}
                </Button>
            </article>

            {modalAbierto && (
                <InfoModal productId={service.id} onClose={() => setModalAbierto(false)} />
            )}
        </>
    );
};

export const ProductCard = ({ product, onCotizar, buttonLabel = 'Cotizar Equipo' }) => {
    const navigate = useNavigate();
    const [modalAbierto, setModalAbierto] = useState(false);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [erroresImg, setErroresImg] = useState({});

    const imagenes = Array.isArray(product.images) && product.images.length > 0
        ? product.images.filter(Boolean)
        : (product.image ? [product.image] : []);

    const safeIdx = imagenes.length > 0 ? currentIdx % imagenes.length : 0;
    const imagenActual = imagenes[safeIdx];
    const showPlaceholder = !imagenActual || erroresImg[safeIdx];
    const tieneMultiples = imagenes.length > 1;

    return (
        <>
            <article
                style={{
                    background: "var(--white)",
                    borderRadius: "10px",
                    border: product.destacado ? "2px solid var(--color-primary)" : "1px solid var(--light-gray)",
                    overflow: "visible",
                    display: "flex",
                    flexDirection: "column",
                    height: "95%",
                    position: "relative",
                    boxShadow: product.destacado ? "0 10px 30px rgba(4, 201, 166, 0.15)" : "0 4px 15px rgba(0,0,0,0.03)",
                    transition: "transform 0.3s ease, box-shadow 0.3s ease",
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-5px)";
                    e.currentTarget.style.boxShadow = "0 15px 35px rgba(0,0,0,0.08)";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = product.destacado ? "0 10px 30px rgba(4, 201, 166, 0.15)" : "0 4px 15px rgba(0,0,0,0.03)";
                }}
            >
                {product.id && <InfoButton onClick={() => setModalAbierto(true)} />}

                {product.destacado && (
                    <span style={{
                        position: "absolute", top: "-10px", left: "50%", transform: "translateX(-50%)",
                        background: "var(--color-primary)", color: "var(--white)",
                        padding: "2px 12px", borderRadius: "20px", fontSize: "10px", fontWeight: "bold",
                        textTransform: "uppercase", letterSpacing: "1px", zIndex: 10
                    }}>
                        Destacado
                    </span>
                )}

                <div style={{
                    position: "relative",
                    height: "170px",
                    background: "var(--bg-color)",
                    overflow: "hidden",
                    borderTopLeftRadius: product.destacado ? "8px" : "9px",
                    borderTopRightRadius: product.destacado ? "8px" : "9px"
                }}>
                    {showPlaceholder ? (
                        <PlaceholderCamera />
                    ) : (
                        <img
                            src={imagenActual}
                            alt={product.name}
                            loading="lazy"
                            onError={() => setErroresImg(prev => ({ ...prev, [safeIdx]: true }))}
                            style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.5s ease" }}
                            onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.05)"}
                            onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                        />
                    )}
                    {!showPlaceholder && (
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.3) 0%, transparent 40%)", pointerEvents: "none" }} />
                    )}

                    {tieneMultiples && (
                        <div
                            style={{
                                position: 'absolute',
                                bottom: '8px',
                                left: '50%',
                                transform: 'translateX(-50%)',
                                display: 'flex',
                                gap: '5px',
                                zIndex: 15,
                                padding: '4px 8px',
                                borderRadius: '999px',
                                background: 'rgba(0, 0, 0, 0.25)',
                                backdropFilter: 'blur(4px)',
                            }}
                        >
                            {imagenes.map((_, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        e.preventDefault();
                                        setCurrentIdx(idx);
                                    }}
                                    aria-label={`Ver imagen ${idx + 1}`}
                                    style={{
                                        width: idx === safeIdx ? '14px' : '6px',
                                        height: '6px',
                                        borderRadius: '999px',
                                        border: 'none',
                                        padding: 0,
                                        cursor: 'pointer',
                                        background: idx === safeIdx ? 'var(--color-primary)' : 'rgba(255, 255, 255, 0.8)',
                                        transition: 'all 0.2s ease',
                                    }}
                                />
                            ))}
                        </div>
                    )}
                </div>

                <div style={{ padding: "20px", display: "flex", flexDirection: "column", flexGrow: 1 }}>
                    {product.category && (
                        <span style={{ color: "var(--text-light)", fontSize: "11px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "5px" }}>
                            {product.category}
                        </span>
                    )}
                    <h3 style={{ color: "var(--color-dark)", fontSize: "18px", margin: "0 0 8px 0", fontWeight: "800" }}>
                        {product.name}
                    </h3>
                    <p
                        style={{
                            color: "var(--text-light)",
                            fontSize: "13px",
                            lineHeight: "1.5",
                            margin: "0 0 15px 0",
                            flexGrow: 1,
                            display: "-webkit-box",
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: "vertical",
                            overflow: "hidden",
                        }}
                        title={product.description}
                    >
                        {product.description}
                    </p>

                    <div style={{ marginBottom: "15px" }}>
                        <span style={{ fontSize: "10px", color: "var(--text-light)", fontWeight: "bold", textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                            Precio
                        </span>

                        <span style={{ fontSize: "18px", fontWeight: "800", color: "var(--color-dark)" }}>
                            {product.price}
                        </span>
                    </div>

                    <Button
                        variant={product.destacado ? "primary" : "outline-dark"}
                        style={{ width: "100%", padding: "10px" }}
                        onClick={() => (onCotizar ? onCotizar() : navigate('/formulario-contacto'))}
                    >
                        {buttonLabel}
                    </Button>
                </div>
            </article>

            {modalAbierto && (
                <InfoModal productId={product.id} onClose={() => setModalAbierto(false)} />
            )}
        </>
    );
};