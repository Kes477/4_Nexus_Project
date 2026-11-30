import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle2, MapPin, Calendar, Check, Star, User, DollarSign, RefreshCw, Mail, Copy, Phone, Award, Clock, Info } from 'lucide-react';

import { Button, Input, Select, Modal, Badge, Stepper, Alert, Loader, Tabs } from '../../components/ui';
import { obtenerDirecciones } from '../../api/direccionService';

const PESTANAS = [
  { key: 'todos', label: 'Todos' },
  { key: 'en_revision', label: 'En Revisión' },
  { key: 'en_proceso', label: 'En Proceso' },
  { key: 'por_calificar', label: 'Por Calificar' },
  { key: 'calificados', label: 'Calificados' },
  { key: 'rechazadas_canceladas', label: 'Rechazadas / Canceladas' },
];

const ESTADOS_EN_PROCESO = ['Aceptada', 'En marcha'];
const ESTADOS_RECHAZADOS_CANCELADOS = ['Rechazado', 'Cancelado'];

const KEYWORDS_TECNICO = [
  'reparac',
  'reparaci',
  'mantenimi',
  't[eé]cnic',
  'revision',
  'revisi[oó]n',
  'diagn[oó]stic',
  'soldadur',
  'calibraci',
  'repuesto',
  'servicio t[eé]cnico',
];

const CATEGORIAS_PILOTO = [
  'fumigacion',
  'fumigación',
  'fotografia',
  'fotografía',
  'mapeo',
  'carrera',
  'fpv',
  'monitoreo',
  'vigilancia',
  'inspeccion',
  'inspección',
  'aereo',
  'aéreo',
  'dron',
  'drone',
  'agricultura',
  'agro',
  'vuelo',
];

const esServicioPiloto = (producto) => {
  if (!producto) return false;

  const tipoServicio = String(
    producto.tipo_servicio ?? producto.tipoServicio ?? ''
  ).toUpperCase();

  if (tipoServicio === 'TECNICO' || tipoServicio === 'REPARACION' || tipoServicio === 'MANTENIMIENTO') {
    return false;
  }
  if (tipoServicio === 'DRON' || tipoServicio === 'PILOTO' || tipoServicio === 'VUELO') {
    return true;
  }

  const esDron = producto.es_servicio_dron ?? producto.esServicioDron;
  if (esDron === true) return true;
  if (esDron === false) return false;

  const categoria = String(producto.categoria ?? producto.categoria_servicio ?? '').toLowerCase();
  if (categoria && CATEGORIAS_PILOTO.some((c) => categoria.includes(c))) {
    return true;
  }

  const nombre = String(producto.nombre ?? '').toLowerCase();
  const descripcion = String(producto.descripcion ?? '').toLowerCase();
  const textoCompleto = `${nombre} ${descripcion}`;

  if (KEYWORDS_TECNICO.some((kw) => new RegExp(kw, 'i').test(textoCompleto))) {
    return false;
  }

  return true;
};

export default function ClienteServicios() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [step, setStep] = useState(1);
  const [requestSuccess, setRequestSuccess] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);

  const [servicios, setServicios] = useState([]);
  const [catalogoServicios, setCatalogoServicios] = useState([]);
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  const [direcciones, setDirecciones] = useState([]);
  const [manualLocation, setManualLocation] = useState(false);

  const [clienteEmail, setClienteEmail] = useState('');
  const [copiedField, setCopiedField] = useState(null);

  const [formData, setFormData] = useState({
    productoId: '',
    location: '',
    date: '',
    time: '',
  });

  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [serviceToRate, setServiceToRate] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [ratingError, setRatingError] = useState(null);

  const [pilotModalService, setPilotModalService] = useState(null);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

  useEffect(() => {
    let activo = true;
    obtenerDirecciones()
      .then((lista) => {
        if (activo) setDirecciones(lista || []);
      })
      .catch((err) => {
        console.error('Error al cargar direcciones:', err);
      });

    const fetchPerfil = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) return;
        const resp = await fetch(`${API_URL}/auth/perfil/`, {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        if (resp.ok) {
          const data = await resp.json();
          if (activo && data.email) {
            setClienteEmail(data.email);
          }
        }
      } catch (err) {
        console.error('Error al obtener perfil:', err);
      }
    };
    fetchPerfil();

    return () => {
      activo = false;
    };
  }, [API_URL]);

  const fetchServicios = useCallback(
    async (silent = false) => {
      try {
        if (!silent) {
          setLoading(true);
          setErrorMsg(null);
        }
        const token = localStorage.getItem('access_token');
        const headers = {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        };

        const [catalogoResp, misionesResp] = await Promise.all([
          fetch(`${API_URL}/catalogo/productos/?tipo_producto=SERVICIO`, { headers }),
          fetch(`${API_URL}/pilotos/misiones/?vista=cliente`, { headers }),
        ]);

        let catList = [];

        if (catalogoResp.ok) {
          const catalogoData = await catalogoResp.json();
          const listaCompleta = Array.isArray(catalogoData)
            ? catalogoData
            : catalogoData.results || [];
          catList = listaCompleta.filter(esServicioPiloto);
          setCatalogoServicios(catList);
        }

        if (misionesResp.ok) {
          const misionesData = await misionesResp.json();
          const lista = Array.isArray(misionesData) ? misionesData : misionesData.results || [];

          if (import.meta.env.DEV) {
            console.log('[ClienteServicios] Misiones recibidas:', lista);
          }

          const mappedServicios = lista.map((m) => {
            let statusText = m.estado;
            if (m.estado === 'COMPLETADA') statusText = 'Completado';
            else if (m.estado === 'EN_CURSO') statusText = 'En marcha';
            else if (m.estado === 'ACEPTADA') statusText = 'Aceptada';
            else if (m.estado === 'PENDIENTE') statusText = 'En revisión';
            else if (m.estado === 'RECHAZADA') statusText = 'Rechazado';
            else if (m.estado === 'CANCELADA') statusText = 'Cancelado';

            const productoCat = catList.find((p) => p.id === m.producto);
            let precioFormateado = 'Cotización pendiente';

            if (productoCat && productoCat.precio_desde) {
              precioFormateado = `L ${Number(productoCat.precio_desde).toLocaleString('es-HN', {
                minimumFractionDigits: 2,
              })}`;
            }

            return {
              id: m.id,
              productId: m.producto,
              title: m.categoria || 'Servicio',
              type: 'Servicio',
              location: m.ubicacion || 'Sin ubicación',
              status: statusText,
              date: new Date(`${m.fecha_programada}T00:00:00`).toLocaleDateString(),
              notes: m.descripcion || 'Sin notas adicionales.',
              pilotoNombre: m.piloto_nombre || '',
              pilotoEmail: m.piloto_email || '',
              pilotoTelefono: m.piloto_telefono || '',
              pilotoLicencia: m.piloto_licencia || '',
              pilotoHorasVuelo: m.piloto_horas_vuelo || 0,
              pilotoCertificacion: m.piloto_certificacion || '',
              isRated: m.esta_calificada,
              price: precioFormateado,
            };
          });

          setServicios(mappedServicios);
        } else {
          const statusCode = misionesResp.status;
          const texto = await misionesResp.text().catch(() => '');
          console.error('[ClienteServicios] Error al cargar misiones', statusCode, texto);
          if (!silent) {
            setErrorMsg(`No se pudieron cargar los servicios (código ${statusCode}).`);
          }
        }
      } catch (error) {
        console.error('[ClienteServicios] Excepción:', error);
        if (!silent) {
          setErrorMsg('Error al cargar los datos. Verifica tu conexión.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [API_URL]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchServicios();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchServicios]);

  useEffect(() => {
    if (loading) return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchServicios(true);
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [loading, fetchServicios]);

  const handleCopy = async (field, value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch (error) {
      console.error(error);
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

  const getStatusBadge = (status) => {
    if (status === 'Completado') return <Badge text={status} color="success" />;
    if (status === 'En marcha') return <Badge text={status} color="primary" />;
    if (status === 'Aceptada') return <Badge text={status} color="info" />;
    if (status === 'En revisión') return <Badge text={status} color="warning" />;
    if (status === 'Rechazado' || status === 'Cancelado') return <Badge text={status} color="danger" />;
    return <Badge text={status} color="dark" />;
  };

  const handleSolicitarServicio = async () => {
    setIsSubmittingRequest(true);
    setErrorMsg(null);

    try {
      const token = localStorage.getItem('access_token');
      const productoSeleccionado = catalogoServicios.find(
        (p) => p.id === parseInt(formData.productoId)
      );

      if (!productoSeleccionado) {
        throw new Error('Selecciona un servicio de vuelo válido.');
      }

      const payload = {
        producto: formData.productoId,
        categoria: productoSeleccionado.nombre || 'Servicio General',
        ubicacion: formData.location,
        fecha_programada: formData.date,
        dron_asignado: 'Por asignar',
        descripcion: `Servicio: ${productoSeleccionado.nombre}\nHora aproximada: ${formData.time}`,
        estado: 'PENDIENTE',
        tipo_mision: 'TERCEROS',
        cliente_email: clienteEmail,
      };

      const response = await fetch(`${API_URL}/pilotos/misiones/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let detalle = 'Error al enviar la solicitud. Revisa los datos.';
        try {
          const errData = await response.json();
          if (errData.producto) {
            detalle = Array.isArray(errData.producto) ? errData.producto[0] : errData.producto;
          } else if (errData.detail) {
            detalle = errData.detail;
          }
        } catch { /* empty */ }
        throw new Error(detalle);
      }

      setRequestSuccess(true);
      setSuccessMsg('Solicitud enviada correctamente.');
      await fetchServicios();
      setActiveTabIndex(0);
    } catch (error) {
      setErrorMsg(error.message);
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  const openRatingModal = (servicio) => {
    if (!servicio.productId) {
      setErrorMsg(
        'Este servicio no está vinculado a un producto en el catálogo, por lo que no puede ser calificado.'
      );
      return;
    }
    setServiceToRate(servicio);
    setRatingValue(5);
    setReviewComment('');
    setRatingError(null);
    setIsRatingModalOpen(true);
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    setIsSubmittingRating(true);
    setRatingError(null);

    try {
      const token = localStorage.getItem('access_token');

      const response = await fetch(`${API_URL}/catalogo/resenias/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          producto: serviceToRate.productId,
          mision: serviceToRate.id,
          calificacion: ratingValue,
          comentario: reviewComment,
        }),
      });

      if (!response.ok) {
        let errorString = 'Error al enviar la calificación. Intenta de nuevo.';
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.indexOf('application/json') !== -1) {
          const errorData = await response.json();
          if (errorData.mision) {
            errorString = Array.isArray(errorData.mision) ? errorData.mision[0] : errorData.mision;
          } else if (errorData.producto) {
            errorString = Array.isArray(errorData.producto) ? errorData.producto[0] : errorData.producto;
          } else if (errorData.non_field_errors) {
            errorString = errorData.non_field_errors[0];
          } else if (errorData.detail) {
            errorString = errorData.detail;
          } else if (errorData.calificacion) {
            errorString = 'La calificación debe estar entre 1 y 5.';
          }
        } else {
          errorString = 'Ocurrió un error en el servidor al procesar tu calificación.';
        }
        throw new Error(errorString);
      }

      setServicios((prev) =>
        prev.map((srv) => (srv.id === serviceToRate.id ? { ...srv, isRated: true } : srv))
      );

      setIsRatingModalOpen(false);
      setSuccessMsg('¡Gracias por tu calificación!');
      fetchServicios();
    } catch (error) {
      setRatingError(error.message);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const tabCounts = useMemo(() => {
    const enRevisionCount = servicios.filter((srv) => srv.status === 'En revisión').length;
    const enProcesoCount = servicios.filter((srv) => ESTADOS_EN_PROCESO.includes(srv.status)).length;
    const porCalificarCount = servicios.filter((srv) => srv.status === 'Completado' && !srv.isRated).length;
    const calificadosCount = servicios.filter((srv) => srv.status === 'Completado' && srv.isRated).length;
    const rechazadasCanceladasCount = servicios.filter((srv) =>
      ESTADOS_RECHAZADOS_CANCELADOS.includes(srv.status)
    ).length;

    return {
      todos: servicios.length,
      en_revision: enRevisionCount,
      en_proceso: enProcesoCount,
      por_calificar: porCalificarCount,
      calificados: calificadosCount,
      rechazadas_canceladas: rechazadasCanceladasCount,
    };
  }, [servicios]);

  const serviciosFiltrados = useMemo(() => {
    if (activeTabIndex === 1) {
      return servicios.filter((srv) => srv.status === 'En revisión');
    }
    if (activeTabIndex === 2) {
      return servicios.filter((srv) => ESTADOS_EN_PROCESO.includes(srv.status));
    }
    if (activeTabIndex === 3) {
      return servicios.filter((srv) => srv.status === 'Completado' && !srv.isRated);
    }
    if (activeTabIndex === 4) {
      return servicios.filter((srv) => srv.status === 'Completado' && srv.isRated);
    }
    if (activeTabIndex === 5) {
      return servicios.filter((srv) => ESTADOS_RECHAZADOS_CANCELADOS.includes(srv.status));
    }
    return servicios;
  }, [servicios, activeTabIndex]);

  const tabsLabels = PESTANAS.map((p) => {
    const count = tabCounts[p.key];
    return count > 0 ? `${p.label} (${count})` : p.label;
  });

  const copyButtonStyle = {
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
    flexShrink: 0,
  };

  if (loading && servicios.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          backgroundColor: 'var(--bg-color)',
        }}
      >
        <Loader text="Cargando panel de servicios..." />
      </div>
    );
  }

  const selectedService = catalogoServicios.find((c) => c.id === parseInt(formData.productoId));
  const formattedPrice = selectedService?.precio_desde
    ? `L ${Number(selectedService.precio_desde).toLocaleString('es-HN', {
        minimumFractionDigits: 2,
      })}`
    : 'Precio no disponible';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        minHeight: '100vh',
        backgroundColor: 'var(--bg-color)',
        fontFamily: "'Roboto', sans-serif",
      }}
    >
      <div style={{ flex: 1, padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '22px', color: 'var(--color-dark)', fontWeight: '800' }}>
              Mis Servicios
            </h1>
            <p style={{ color: 'var(--text-light)', fontSize: '13px', marginTop: '4px' }}>
              Gestiona tus solicitudes y el estado de cada servicio.
            </p>
          </div>
          <Button
            variant="outline-dark"
            size="sm"
            onClick={() => fetchServicios()}
            disabled={loading}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refrescar
          </Button>
        </div>

        {errorMsg && <Alert type="danger" title="Atención" message={errorMsg} onClose={() => setErrorMsg(null)} />}
        {successMsg && (
          <Alert type="success" title="Éxito" message={successMsg} onClose={() => setSuccessMsg(null)} />
        )}

        <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '300px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div
              style={{
                backgroundColor: 'var(--white)',
                padding: '8px 16px',
                borderRadius: '10px',
                border: '1px solid var(--light-gray)',
              }}
            >
              <Tabs
                tabs={tabsLabels}
                activeTab={activeTabIndex}
                onChange={(index) => setActiveTabIndex(index)}
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: '16px',
              }}
            >
              {serviciosFiltrados.length === 0 ? (
                <div
                  style={{
                    gridColumn: '1 / -1',
                    textAlign: 'center',
                    padding: '40px',
                    backgroundColor: 'var(--white)',
                    borderRadius: '10px',
                    border: '1px dashed var(--light-gray)',
                  }}
                >
                  <p style={{ color: 'var(--text-light)', fontSize: '14px' }}>
                    No hay servicios en esta categoría.
                  </p>
                </div>
              ) : (
                serviciosFiltrados.map((srv) => (
                  <div
                    key={srv.id}
                    style={{
                      backgroundColor: 'var(--white)',
                      border: '1px solid var(--light-gray)',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                      boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
                    }}
                  >
                    <div
                      style={{
                        height: '70px',
                        backgroundColor: 'var(--color-dark)',
                        position: 'relative',
                        padding: '12px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <span
                        style={{
                          fontSize: '10px',
                          color: 'rgba(255,255,255,0.7)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                        }}
                      >
                        {srv.type}
                      </span>
                      <h3 style={{ margin: '2px 0 0 0', fontSize: '15px', color: 'var(--white)', fontWeight: 'bold' }}>
                        {srv.title}
                      </h3>
                      <div style={{ position: 'absolute', top: '10px', right: '10px' }}>
                        {getStatusBadge(srv.status)}
                      </div>
                    </div>

                    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '13px',
                          color: 'var(--text-light)',
                        }}
                      >
                        <DollarSign size={16} color="var(--color-primary)" />
                        <span>
                          Precio: <strong style={{ color: 'var(--color-dark)' }}>{srv.price}</strong>
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          fontSize: '13px',
                          color: 'var(--text-light)',
                        }}
                      >
                        <MapPin size={16} color="var(--color-primary)" /> <span>{srv.location}</span>
                      </div>

                      {srv.pilotoNombre && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '13px',
                            color: 'var(--text-light)',
                          }}
                        >
                          <User size={16} color="var(--color-primary)" />{' '}
                          <span>
                            Piloto: <strong>{srv.pilotoNombre}</strong>
                          </span>
                        </div>
                      )}

                      {srv.pilotoEmail && (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '13px',
                            color: 'var(--text-light)',
                          }}
                        >
                          <Mail size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              color: 'var(--color-dark)',
                              flex: 1,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              fontSize: '12px',
                            }}
                            title={srv.pilotoEmail}
                          >
                            {srv.pilotoEmail}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(`piloto-${srv.id}`, srv.pilotoEmail)}
                            style={copyButtonStyle}
                            title={copiedField === `piloto-${srv.id}` ? 'Copiado' : 'Copiar correo del piloto'}
                          >
                            {copiedField === `piloto-${srv.id}` ? (
                              <Check size={14} color="var(--color-success)" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      )}

                      <div
                        style={{
                          marginTop: 'auto',
                          paddingTop: '12px',
                          borderTop: '1px solid var(--light-gray)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div>
                          <span
                            style={{
                              display: 'block',
                              fontSize: '10px',
                              color: 'var(--text-light)',
                              textTransform: 'uppercase',
                            }}
                          >
                            Fecha
                          </span>
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 'bold',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Calendar size={12} /> {srv.date}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {(srv.pilotoNombre || srv.pilotoEmail) && (
                            <Button
                              variant="outline-dark"
                              size="sm"
                              onClick={() => setPilotModalService(srv)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                padding: '6px 10px',
                                fontSize: '12px',
                              }}
                            >
                              <Info size={14} /> Piloto
                            </Button>
                          )}

                          {srv.status === 'Completado' &&
                            (srv.isRated ? (
                              <Badge text="Calificado" color="success" />
                            ) : (
                              <Button
                                variant="primary"
                                size="sm"
                                onClick={() => openRatingModal(srv)}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  padding: '6px 12px',
                                  fontSize: '12px',
                                }}
                              >
                                <Star size={14} /> Calificar
                              </Button>
                            ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div
            style={{
              width: '340px',
              flexShrink: 0,
              backgroundColor: 'var(--white)',
              border: '1px solid var(--light-gray)',
              borderRadius: '10px',
              overflow: 'hidden',
              boxShadow: '0 2px 10px rgba(0,0,0,0.02)',
            }}
          >
            <div
              style={{
                padding: '16px',
                borderBottom: '1px solid var(--light-gray)',
                backgroundColor: 'var(--bg-color)',
              }}
            >
              <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                Solicitar Servicio
              </h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '11px', color: 'var(--text-light)' }}>
                Solo servicios de vuelo con dron.
              </p>

              <div style={{ marginTop: '12px' }}>
                <Stepper steps={['Detalles', 'Fecha y Hora', 'Revisión']} currentStep={step - 1} />
              </div>
            </div>

            <div
              style={{
                padding: '16px',
                minHeight: '280px',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {requestSuccess ? (
                <div style={{ textAlign: 'center', margin: 'auto' }}>
                  <CheckCircle2 size={40} color="var(--color-success)" style={{ margin: '0 auto 12px' }} />
                  <h3 style={{ margin: '0 0 8px 0', fontSize: '15px', color: 'var(--color-dark)' }}>
                    Solicitud Enviada
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '16px' }}>
                    El servicio para <strong>{formData.location}</strong> ha sido enviado.
                  </p>
                  <Button
                    variant="outline-dark"
                    size="sm"
                    onClick={() => {
                      setStep(1);
                      setRequestSuccess(false);
                      setFormData({ productoId: '', location: '', date: '', time: '' });
                      setManualLocation(false);
                    }}
                  >
                    Nueva solicitud
                  </Button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', flex: 1 }}>
                  {step === 1 && (
                    <>
                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: 'var(--text-light)',
                            marginBottom: '4px',
                          }}
                        >
                          Servicio a solicitar
                        </label>
                        <Select
                          options={[
                            { value: '', label: 'Seleccione un servicio...' },
                            ...catalogoServicios.map((cat) => ({ value: cat.id, label: cat.nombre })),
                          ]}
                          value={formData.productoId}
                          onChange={(e) => setFormData({ ...formData, productoId: e.target.value })}
                        />
                        {formData.productoId && (
                          <div
                            style={{
                              marginTop: '8px',
                              padding: '8px',
                              backgroundColor: 'rgba(4, 201, 166, 0.1)',
                              borderRadius: '6px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              color: 'var(--color-primary)',
                              fontSize: '12px',
                              fontWeight: 'bold',
                            }}
                          >
                            <DollarSign size={14} />
                            Precio est.: {formattedPrice}
                          </div>
                        )}
                        {catalogoServicios.length === 0 && (
                          <p
                            style={{
                              marginTop: '8px',
                              fontSize: '11px',
                              color: 'var(--color-warning)',
                            }}
                          >
                            No hay servicios de vuelo disponibles.
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: 'var(--text-light)',
                            marginBottom: '4px',
                          }}
                        >
                          Ubicación
                        </label>
                        {direcciones.length > 0 && !manualLocation ? (
                          <Select
                            options={[
                              { value: '', label: 'Seleccione una dirección...' },
                              ...direcciones.map((d) => ({
                                value: `${d.linea_direccion1}, ${d.ubicacion_texto}`,
                                label: `${d.linea_direccion1} (${d.ubicacion_texto})`,
                              })),
                              { value: 'manual', label: 'Otra dirección manual...' },
                            ]}
                            value={formData.location}
                            onChange={(e) => {
                              if (e.target.value === 'manual') {
                                setManualLocation(true);
                                setFormData({ ...formData, location: '' });
                              } else {
                                setFormData({ ...formData, location: e.target.value });
                              }
                            }}
                          />
                        ) : (
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <Input
                              value={formData.location}
                              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                              placeholder="Ej. Finca El Aguán"
                            />
                            {direcciones.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setManualLocation(false);
                                  setFormData({ ...formData, location: '' });
                                }}
                                style={{
                                  alignSelf: 'flex-start',
                                  background: 'none',
                                  border: 'none',
                                  color: 'var(--color-primary)',
                                  fontSize: '11px',
                                  cursor: 'pointer',
                                  marginTop: '6px',
                                  padding: 0,
                                  textDecoration: 'underline',
                                }}
                              >
                                Volver a mis direcciones guardadas
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <Button
                        variant="primary"
                        onClick={() => setStep(2)}
                        disabled={!formData.productoId || !formData.location}
                        style={{
                          marginTop: 'auto',
                          display: 'flex',
                          justifyContent: 'center',
                          gap: '6px',
                          padding: '10px',
                        }}
                      >
                        Siguiente <ArrowRight size={16} />
                      </Button>
                    </>
                  )}

                  {step === 2 && (
                    <>
                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: 'var(--text-light)',
                            marginBottom: '4px',
                          }}
                        >
                          Fecha de operación
                        </label>
                        <Input
                          type="date"
                          value={formData.date}
                          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        />
                      </div>
                      <div>
                        <label
                          style={{
                            display: 'block',
                            fontSize: '11px',
                            fontWeight: 'bold',
                            color: 'var(--text-light)',
                            marginBottom: '4px',
                          }}
                        >
                          Hora aproximada
                        </label>
                        <Input
                          type="time"
                          value={formData.time}
                          onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                        <Button
                          variant="outline-dark"
                          onClick={() => setStep(1)}
                          style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', padding: '10px' }}
                        >
                          <ArrowLeft size={16} /> Atrás
                        </Button>
                        <Button
                          variant="primary"
                          onClick={() => setStep(3)}
                          disabled={!formData.date || !formData.time}
                          style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', padding: '10px' }}
                        >
                          Revisar <ArrowRight size={16} />
                        </Button>
                      </div>
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <div
                        style={{
                          backgroundColor: 'var(--bg-color)',
                          padding: '12px',
                          borderRadius: '6px',
                          border: '1px solid var(--light-gray)',
                        }}
                      >
                        <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--color-dark)' }}>
                          Resumen
                        </h4>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px' }}>
                          <strong>Servicio:</strong> {selectedService?.nombre}
                        </p>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px' }}>
                          <strong>Precio:</strong> {formattedPrice}
                        </p>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px' }}>
                          <strong>Fecha:</strong> {formData.date}
                        </p>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px' }}>
                          <strong>Hora:</strong> {formData.time}
                        </p>
                        <p style={{ margin: '0 0 4px 0', fontSize: '12px' }}>
                          <strong>Lugar:</strong> {formData.location}
                        </p>
                        <p style={{ margin: 0, fontSize: '12px' }}>
                          <strong>Contacto:</strong> {clienteEmail || 'Cargando...'}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                        <Button
                          variant="outline-dark"
                          onClick={() => setStep(2)}
                          style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', padding: '10px' }}
                        >
                          <ArrowLeft size={16} /> Atrás
                        </Button>
                        <Button
                          variant="primary"
                          onClick={handleSolicitarServicio}
                          disabled={isSubmittingRequest}
                          style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: '6px', padding: '10px' }}
                        >
                          {isSubmittingRequest ? (
                            'Enviando...'
                          ) : (
                            <>
                              <Check size={16} /> Enviar
                            </>
                          )}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(pilotModalService)}
        onClose={() => setPilotModalService(null)}
        title="Información del Piloto"
      >
        {pilotModalService && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div
              style={{
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-color)',
                border: '1px solid var(--light-gray)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ fontSize: '15px', fontWeight: 'bold', color: 'var(--color-dark)' }}>
                  {pilotModalService.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '2px' }}>
                  {pilotModalService.location}
                </div>
              </div>
              {getStatusBadge(pilotModalService.status)}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <User size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span>
                  Nombre: <strong style={{ color: 'var(--color-dark)' }}>{pilotModalService.pilotoNombre || 'No disponible'}</strong>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <Mail size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  Correo: <strong style={{ color: 'var(--color-dark)' }}>{pilotModalService.pilotoEmail || 'No disponible'}</strong>
                </span>
                {pilotModalService.pilotoEmail && (
                  <button
                    type="button"
                    onClick={() => handleCopy(`modal-email-${pilotModalService.id}`, pilotModalService.pilotoEmail)}
                    style={copyButtonStyle}
                    title={copiedField === `modal-email-${pilotModalService.id}` ? 'Copiado' : 'Copiar correo'}
                  >
                    {copiedField === `modal-email-${pilotModalService.id}` ? (
                      <Check size={14} color="var(--color-success)" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <Phone size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span style={{ flex: 1 }}>
                  Teléfono: <strong style={{ color: 'var(--color-dark)' }}>{pilotModalService.pilotoTelefono || 'No registrado'}</strong>
                </span>
                {pilotModalService.pilotoTelefono && (
                  <button
                    type="button"
                    onClick={() => handleCopy(`modal-tel-${pilotModalService.id}`, pilotModalService.pilotoTelefono)}
                    style={copyButtonStyle}
                    title={copiedField === `modal-tel-${pilotModalService.id}` ? 'Copiado' : 'Copiar teléfono'}
                  >
                    {copiedField === `modal-tel-${pilotModalService.id}` ? (
                      <Check size={14} color="var(--color-success)" />
                    ) : (
                      <Copy size={14} />
                    )}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <Award size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span>
                  Licencia aeronáutica:{' '}
                  <strong style={{ color: 'var(--color-dark)' }}>
                    {pilotModalService.pilotoLicencia || 'No registrada'}
                  </strong>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <Clock size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span>
                  Horas de vuelo:{' '}
                  <strong style={{ color: 'var(--color-dark)' }}>
                    {Number(pilotModalService.pilotoHorasVuelo || 0).toFixed(1)} h
                  </strong>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-light)' }}>
                <Award size={16} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span>
                  Certificación:{' '}
                  <strong style={{ color: 'var(--color-dark)' }}>
                    {pilotModalService.pilotoCertificacion || 'No registrada'}
                  </strong>
                </span>
              </div>
            </div>

            {pilotModalService.notes && (
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--color-dark)',
                  backgroundColor: 'var(--bg-color)',
                  padding: '10px',
                  borderRadius: '6px',
                  border: '1px solid var(--light-gray)',
                  whiteSpace: 'pre-line',
                }}
              >
                {pilotModalService.notes}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              <Button variant="primary" size="sm" onClick={() => setPilotModalService(null)}>
                Cerrar
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal isOpen={isRatingModalOpen} onClose={() => setIsRatingModalOpen(false)} title="Calificar Servicio">
        <form onSubmit={handleSubmitRating} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {ratingError && (
            <Alert type="danger" title="Error" message={ratingError} onClose={() => setRatingError(null)} />
          )}

          <div style={{ textAlign: 'center' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', color: 'var(--color-dark)' }}>
              {serviceToRate?.title}
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: 'var(--text-light)' }}>
              ¿Cómo fue tu experiencia con este servicio?
            </p>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRatingValue(star)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
              >
                <Star
                  size={36}
                  fill={star <= ratingValue ? 'var(--color-warning)' : 'none'}
                  color={star <= ratingValue ? 'var(--color-warning)' : 'var(--light-gray)'}
                />
              </button>
            ))}
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontSize: '12px',
                fontWeight: 'bold',
                color: 'var(--text-light)',
                marginBottom: '6px',
              }}
            >
              Comentario (Opcional)
            </label>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Cuéntanos qué tal estuvo el servicio..."
              rows={4}
              style={{
                width: '100%',
                padding: '12px',
                borderRadius: '8px',
                border: '1px solid var(--light-gray)',
                fontSize: '14px',
                fontFamily: 'inherit',
                color: 'var(--color-dark)',
                outline: 'none',
                resize: 'vertical',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            <Button variant="outline-dark" type="button" onClick={() => setIsRatingModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={isSubmittingRating}>
              {isSubmittingRating ? 'Enviando...' : 'Enviar Calificación'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}