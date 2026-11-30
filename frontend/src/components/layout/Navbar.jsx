import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown, User, LogOut, LayoutDashboard, CreditCard, Plane, MessageSquare,
  Navigation, Sun, Moon, Package, Wrench, Bell, Check, Trash2, X, AlertTriangle,
  ShieldCheck, ThumbsUp, ShoppingCart, Home, Users, Mail, History, Tag, Receipt,
  Star, ClipboardList, Workflow, BookOpen, Shield, Briefcase, Headset,
  ClipboardCheck, Layers, Box, Palette, BarChart3
} from 'lucide-react';
import { Button, Modal } from '../ui';
import { useSesion } from '../../hooks/useSesion';
import { obtenerPaneles } from '../../config/paneles';

import {
  PERMISOS_PANEL_GESTION,
  PERMISOS_MENU_ADMIN
} from '../../config/permisos';

import { useCarrito } from '../../hooks/useCarrito';
import { useTheme } from '../../context/useTheme';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const PALETAS_POR_MODO = {
  light: [
    { id: 'default', nombre: 'Nexus Clásico', preview: '#04c9a6', acento: '#04c9a6' },
    { id: 'oceano', nombre: 'Océano', preview: 'linear-gradient(135deg, #0ea5e9 0%, #2dd2f6 100%)', acento: '#0ea5e9' },
    { id: 'zafiro', nombre: 'Zafiro', preview: 'linear-gradient(135deg, #2c365e 0%, #43538c 100%)', acento: '#2c365e' },
    { id: 'glaciar', nombre: 'Glaciar', preview: 'linear-gradient(135deg, #0891b2 0%, #04c9a6 100%)', acento: '#0891b2' },
    { id: 'brisa', nombre: 'Brisa Menta', preview: 'linear-gradient(135deg, #0d9488 0%, #04c9a6 100%)', acento: '#0d9488' },
    { id: 'niebla', nombre: 'Niebla Lunar', preview: 'linear-gradient(135deg, #2c3e50 0%, #5f7995 100%)', acento: '#435e79' },
    { id: 'aurora', nombre: 'Aurora Vivid', preview: 'linear-gradient(135deg, #af6dff 0%, #ff64b4 100%)', acento: '#9333ea' },
    { id: 'atardecer', nombre: 'Atardecer', preview: 'linear-gradient(135deg, #f97316 0%, #ec4899 60%, #7c3aed 100%)', acento: '#ea580c' },
    { id: 'ororosa', nombre: 'Oro Rosa', preview: 'linear-gradient(135deg, #f59e0b 0%, #f472b6 55%, #c084fc 100%)', acento: '#d9468f' },
    { id: 'indigo', nombre: 'Índigo Glow', preview: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)', acento: '#6366f1' },
    { id: 'lavanda', nombre: 'Lavanda Cósmica', preview: 'linear-gradient(135deg, #a99bf7 0%, #8b5cf6 50%, #581c87 100%)', acento: '#7c3aed' },
    { id: 'coral', nombre: 'Coral Suave', preview: 'linear-gradient(135deg, #f97316 0%, #f02558 100%)', acento: '#f97316' },
  ],
  dark: [
    { id: 'default', nombre: 'Nexus Clásico', preview: '#04c9a6', acento: '#04c9a6' },
    { id: 'abismo', nombre: 'Abismo Teal', preview: 'linear-gradient(135deg, #0e5e6f 0%, #04c9a6 100%)', acento: '#14b8a6' },
    { id: 'ciber', nombre: 'Ciber Cian', preview: 'linear-gradient(135deg, #0284c7 0%, #2dd2f6 100%)', acento: '#2dd2f6' },
    { id: 'noche', nombre: 'Azul Noche', preview: 'linear-gradient(135deg, #2c365e 0%, #0ea5e9 100%)', acento: '#38bdf8' },
    { id: 'pizarra', nombre: 'Pizarra Menta', preview: 'linear-gradient(135deg, #0d9488 0%, #10b981 100%)', acento: '#10b981' },
    { id: 'niebla', nombre: 'Niebla Lunar', preview: 'linear-gradient(135deg, #3a506b 0%, #5f7995 100%)', acento: '#6c8aad' },
    { id: 'aurora', nombre: 'Aurora Neón', preview: 'linear-gradient(135deg, #af6dff 0%, #ff64b4 100%)', acento: '#c084fc' },
    { id: 'atardecer', nombre: 'Ocaso Ámbar', preview: 'linear-gradient(135deg, #f97316 0%, #ec4899 60%, #9333ea 100%)', acento: '#fb923c' },
    { id: 'ororosa', nombre: 'Rosa Dorado', preview: 'linear-gradient(135deg, #fbbf24 0%, #f472b6 55%, #c084fc 100%)', acento: '#f472b6' },
    { id: 'indigo', nombre: 'Índigo Eléctrico', preview: 'linear-gradient(135deg, #6366f1 0%, #a78bfa 100%)', acento: '#818cf8' },
    { id: 'lavanda', nombre: 'Lavanda Estelar', preview: 'linear-gradient(135deg, #a99bf7 0%, #8b5cf6 50%, #6d28d9 100%)', acento: '#a78bfa' },
    { id: 'coral', nombre: 'Coral Neón', preview: 'linear-gradient(135deg, #fb923c 0%, #f02558 100%)', acento: '#fb923c' },
  ],
};

const publicNavItems = [
  { id: 'inicio', label: 'Inicio', dedicatedPath: null, icono: Home },
  { id: 'nosotros', label: 'Nosotros', dedicatedPath: null, icono: Users },
  {
    id: 'catalogo',
    label: 'Catálogo',
    icono: Layers,
    submenu: [
      { id: 'equipos', label: 'Drones', dedicatedPath: '/catalog', icono: Plane },
      { id: 'suscripciones', label: 'Suscripciones', dedicatedPath: '/suscription', icono: CreditCard },
      { id: 'servicios', label: 'Servicios', dedicatedPath: '/services', icono: Briefcase },
    ],
  },
  { id: 'proceso', label: 'Proceso', dedicatedPath: null, icono: Workflow },
  { id: 'contacto', label: 'Contacto', dedicatedPath: null, icono: Mail },
];

const menusPorRol = {
  cliente: {
    titulo: 'Operaciones',
    rutaBase: '/cliente',
    opciones: [
      { ruta: 'drones', nombre: 'Drones', icono: Plane },
      { ruta: 'suscripciones', nombre: 'Suscripciones', icono: CreditCard },
      { ruta: 'servicios', nombre: 'Servicios', icono: Briefcase },
      { ruta: 'equipos', nombre: 'Mis equipos', icono: Box },
      { ruta: 'reparaciones', nombre: 'Mis reparaciones', icono: Wrench },
      { ruta: 'historial-reparaciones', nombre: 'Historial de reparaciones', icono: ClipboardCheck },
      { ruta: 'historial', nombre: 'Historial de servicios', icono: History },
    ],
  },
  admin: {
    titulo: 'Gestión',
    rutaBase: '/admin',
    opciones: [
      { ruta: 'usuarios', nombre: 'Usuarios', icono: Users },
      { ruta: 'roles', nombre: 'Roles y permisos', icono: Shield },
      { ruta: 'operaciones', nombre: 'Productos', icono: Package },
      { ruta: 'inventario', nombre: 'Inventario', icono: Package },
      { ruta: 'reparaciones', nombre: 'Reparaciones', icono: Wrench },
      { ruta: 'precios', nombre: 'Precios', icono: Tag },
      { ruta: 'historial', nombre: 'Historial', icono: History },
      { ruta: 'reportes', nombre: 'Reportes', icono: BarChart3},
    ],
  },
  piloto: {
    titulo: 'Vuelos',
    rutaBase: '/piloto',
    opciones: [
      { ruta: 'misiones', nombre: 'Mis Misiones', icono: Navigation },
      { ruta: 'bitacora', nombre: 'Bitácora', icono: BookOpen },
      { ruta: 'facturacion', nombre: 'Facturación', icono: Receipt },
      { ruta: 'historial', nombre: 'Calificaciones', icono: Star },
    ],
  },
  tecnico: {
    titulo: 'Mantenimiento',
    rutaBase: '/tecnico',
    opciones: [
      { ruta: 'ordenes', nombre: 'Órdenes asignadas', icono: ClipboardList },
    ],
  },
};

const ESTADOS_MISION_CLIENTE = {
  ACEPTADA: { title: 'Solicitud aceptada', type: 'aprobacion' },
  EN_CURSO: { title: 'Servicio en curso', type: 'licencia' },
  COMPLETADA: { title: 'Servicio completado', type: 'aprobacion' },
  RECHAZADA: { title: 'Solicitud rechazada', type: 'alerta' },
  CANCELADA: { title: 'Servicio cancelado', type: 'alerta' },
};

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const servicesMenuRef = useRef(null);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const catalogMenuRef = useRef(null);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const userMenuRef = useRef(null);
  const [isDesignModalOpen, setIsDesignModalOpen] = useState(false);

  const [hoveredPath, setHoveredPath] = useState(null);
  const [isThemeHovered, setIsThemeHovered] = useState(false);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [leidasIds, setLeidasIds] = useState([]);
  const [eliminadasIds, setEliminadasIds] = useState([]);
  const [filtroNotif, setFiltroNotif] = useState('todas');

  const eliminadasRef = useRef([]);
  const prevNotifsRef = useRef([]);

  const { theme, toggleTheme } = useTheme();
  const isLight = theme === 'light';

  const [paletaLight, setPaletaLight] = useState(
    () => localStorage.getItem('nexus_palette_light') || 'default'
  );
  const [paletaDark, setPaletaDark] = useState(
    () => localStorage.getItem('nexus_palette_dark') || 'default'
  );

  const {
    usuario,
    rol,
    cerrarSesion,
    tieneRol,
    tienePermiso,
    tieneAlgunPermiso,
  } = useSesion();

  const { cantidadArticulos } = useCarrito();

  const panelesDisponibles = obtenerPaneles(usuario);

  const panelActual = panelesDisponibles.find(panel =>
    location.pathname === panel.base ||
    location.pathname.startsWith(panel.base + '/')
  );

  const userRole =
    panelActual?.id ||
    panelesDisponibles[0]?.id ||
    rol ||
    'cliente';

  const esAdministrador =
    tieneRol('Administrador')
    || usuario?.is_superuser === true;

  const puedeGestionar =
    esAdministrador
    || tieneAlgunPermiso(PERMISOS_PANEL_GESTION);

  const mostrarGestion =
    puedeGestionar
    && (
      location.pathname.startsWith('/admin')
      || userRole === 'admin'
    );

  const menuOriginal = mostrarGestion
    ? menusPorRol.admin
    : (menusPorRol[userRole] || menusPorRol.cliente);

  const configuracionMenu = mostrarGestion
    ? {
        ...menuOriginal,
        opciones: menuOriginal.opciones.filter(opcion => {
          if (opcion.ruta === 'inventario') {
            return tieneAlgunPermiso([
              'inventario.view_almacen',
              'inventario.view_inventario',
              'inventario.view_movimientoinventario',
              'inventario.view_estadodron'
            ]);
          }

          const permiso = PERMISOS_MENU_ADMIN[opcion.ruta];
          if (permiso) {
            return tienePermiso(permiso);
          }
          return esAdministrador;
        }),
      }
    : menuOriginal;

  const basePath = configuracionMenu.rutaBase;

  const inicioPanel =
    panelActual?.ruta ||
    panelesDisponibles.find(p => p.id === userRole)?.ruta ||
    '/seleccionar-panel';

  const isDashboard =
    location.pathname.startsWith('/cliente') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/piloto') ||
    location.pathname.startsWith('/tecnico') ||
    location.pathname.startsWith('/dashboard');

  const isLanding = location.pathname === '/';

  const paletaActiva = isLight ? paletaLight : paletaDark;
  const paletasDisponibles = isLight ? PALETAS_POR_MODO.light : PALETAS_POR_MODO.dark;

  useEffect(() => {
    eliminadasRef.current = eliminadasIds;
  }, [eliminadasIds]);

  useEffect(() => {
    if (usuario?.id && paletaActiva !== 'default') {
      document.documentElement.setAttribute('data-palette', paletaActiva);
    } else {
      document.documentElement.removeAttribute('data-palette');
    }
  }, [usuario?.id, paletaActiva, theme]);

  const seleccionarPaleta = (paletaId) => {
    if (isLight) {
      setPaletaLight(paletaId);
      localStorage.setItem('nexus_palette_light', paletaId);
    } else {
      setPaletaDark(paletaId);
      localStorage.setItem('nexus_palette_dark', paletaId);
    }
  };

  useEffect(() => {
    if (!isUserOpen) return;

    const manejarClickExterno = (evento) => {
      if (userMenuRef.current && !userMenuRef.current.contains(evento.target)) {
        setIsUserOpen(false);
        setHoveredPath(null);
      }
    };

    const manejarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        setIsUserOpen(false);
        setHoveredPath(null);
      }
    };

    document.addEventListener('pointerdown', manejarClickExterno);
    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('pointerdown', manejarClickExterno);
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [isUserOpen]);

  useEffect(() => {
    if (!isCatalogOpen) return;

    const manejarClickExterno = (evento) => {
      if (catalogMenuRef.current && !catalogMenuRef.current.contains(evento.target)) {
        setIsCatalogOpen(false);
        setHoveredPath(null);
      }
    };

    const manejarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        setIsCatalogOpen(false);
        setHoveredPath(null);
      }
    };

    document.addEventListener('pointerdown', manejarClickExterno);
    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('pointerdown', manejarClickExterno);
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [isCatalogOpen]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsUserOpen(false);
      setIsCatalogOpen(false);
      setHoveredPath(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [location.key]);

  useEffect(() => {
    let isMounted = true;

    if (usuario?.id) {
      const storedLeidas = localStorage.getItem(`nexus_notif_leidas_${usuario.id}`);
      const storedEliminadas = localStorage.getItem(`nexus_notif_eliminadas_${usuario.id}`);

      const parsedLeidas = storedLeidas ? JSON.parse(storedLeidas) : [];
      const parsedEliminadas = storedEliminadas ? JSON.parse(storedEliminadas) : [];
      eliminadasRef.current = parsedEliminadas;

      setTimeout(() => {
        if (isMounted) {
          setLeidasIds(parsedLeidas);
          setEliminadasIds(parsedEliminadas);
          setNotificaciones([]);
          prevNotifsRef.current = [];
        }
      }, 0);
    } else {
      eliminadasRef.current = [];
      setTimeout(() => {
        if (isMounted) {
          setLeidasIds([]);
          setEliminadasIds([]);
          setNotificaciones([]);
          prevNotifsRef.current = [];
        }
      }, 0);
    }

    return () => { isMounted = false; };
  }, [usuario?.id]);

  useEffect(() => {
    if (!usuario?.id || !isDashboard) {
      const timer = setTimeout(() => setNotificaciones([]), 0);
      return () => clearTimeout(timer);
    }

    let isMounted = true;

    const obtenerEliminadasActuales = () => {
      let guardadas = [];
      try {
        const raw = localStorage.getItem(`nexus_notif_eliminadas_${usuario.id}`);
        if (raw) guardadas = JSON.parse(raw);
      } catch {
        guardadas = [];
      }
      return new Set([...eliminadasRef.current, ...guardadas]);
    };

    const fetchNotificaciones = async (isInitial = false) => {
      try {
        const token = localStorage.getItem('access_token');
        if (!token) return;

        const headers = { Authorization: `Bearer ${token}` };
        let notifs = [];

        if (userRole === 'piloto') {
          const response = await fetch(`${API_URL}/pilotos/misiones/?estado=PENDIENTE`, { headers });
          if (response.ok) {
            const data = await response.json();
            const misionesPendientes = Array.isArray(data) ? data : (data.results || []);

            const misMisiones = misionesPendientes.filter(m => {
              const pilotId = m.piloto_id || m.piloto || m.id_piloto;
              if (pilotId) return pilotId === usuario.id;
              return true;
            });

            notifs = misMisiones.map(m => ({
              id: `mision-${m.id}`,
              type: 'aprobacion',
              title: 'Nueva misión asignada',
              detail: `${m.categoria} en ${m.ubicacion}`,
              time: m.fecha_creacion || new Date().toISOString(),
              link: `${basePath}/misiones?id=${m.id}`,
            }));
          }
        } else if (userRole === 'cliente') {
          const [misionesResp, ordenesResp] = await Promise.all([
            fetch(`${API_URL}/pilotos/misiones/?vista=cliente`, { headers }).catch(() => null),
            fetch(`${API_URL}/reparaciones/ordenes/`, { headers }).catch(() => null),
          ]);

          if (misionesResp && misionesResp.ok) {
            const data = await misionesResp.json();
            const misiones = Array.isArray(data) ? data : (data.results || []);

            misiones
              .filter(m => m.estado && m.estado !== 'PENDIENTE')
              .forEach(m => {
                const info = ESTADOS_MISION_CLIENTE[m.estado] || {
                  title: 'Actualización de servicio',
                  type: 'aprobacion',
                };
                const detallePiloto = m.piloto_nombre ? ` · Piloto: ${m.piloto_nombre}` : '';
                notifs.push({
                  id: `cliente-mision-${m.id}-${m.estado}`,
                  type: info.type,
                  title: info.title,
                  detail: `${m.categoria || 'Servicio'} en ${m.ubicacion || 'ubicación'}${detallePiloto}`,
                  time: m.fecha_cierre || m.fecha_creacion || new Date().toISOString(),
                  link: `${basePath}/servicios`,
                });
              });
          }

          if (ordenesResp && ordenesResp.ok) {
            const data = await ordenesResp.json();
            const ordenes = Array.isArray(data) ? data : (data.results || []);

            ordenes.forEach(o => {
              const estado = String(o.estado_display || o.estado || 'Actualizada');
              notifs.push({
                id: `cliente-orden-${o.id}-${estado}`,
                type: 'mantenimiento',
                title: 'Estado de reparación',
                detail: `Orden #${o.id} · ${estado}`,
                time: o.fecha_actualizacion || o.fecha_creacion || o.created_at || new Date().toISOString(),
                link: `${basePath}/reparaciones`,
              });
            });
          }
        } else if (userRole === 'admin') {
          const [solicitudesResp, ordenesResp] = await Promise.all([
            fetch(`${API_URL}/gestion/solicitudes-piloto/`, { headers }).catch(() => null),
            fetch(`${API_URL}/reparaciones/ordenes/`, { headers }).catch(() => null),
          ]);

          if (solicitudesResp && solicitudesResp.ok) {
            const data = await solicitudesResp.json();
            const solicitudes = Array.isArray(data) ? data : (data.results || []);

            solicitudes.forEach(s => {
              const detalle = s.usuario_nombre || s.usuario_email || s.numero_licencia_aeronautica || `Solicitud #${s.id}`;
              notifs.push({
                id: `admin-solicitud-${s.id}`,
                type: 'licencia',
                title: 'Solicitud de rol Piloto',
                detail: `${detalle}`,
                time: s.fecha_solicitud || new Date().toISOString(),
                link: `${basePath}/usuarios`,
              });
            });
          }

          if (ordenesResp && ordenesResp.ok) {
            const data = await ordenesResp.json();
            const ordenes = Array.isArray(data) ? data : (data.results || []);

            ordenes
              .filter(o => {
                const estado = String(o.estado || '').toUpperCase();
                return !o.tecnico && !o.tecnico_id && !['COMPLETADA', 'ENTREGADA', 'CANCELADA', 'CERRADA'].includes(estado);
              })
              .forEach(o => {
                notifs.push({
                  id: `admin-orden-${o.id}`,
                  type: 'mantenimiento',
                  title: 'Reparación sin técnico asignado',
                  detail: `Orden #${o.id}${o.estado ? ` · ${o.estado}` : ''}`,
                  time: o.fecha_creacion || o.created_at || new Date().toISOString(),
                  link: `${basePath}/reparaciones`,
                });
              });
          }
        } else if (userRole === 'tecnico') {
          const ordenesResp = await fetch(`${API_URL}/reparaciones/ordenes/`, { headers });
          if (ordenesResp.ok) {
            const data = await ordenesResp.json();
            const ordenes = Array.isArray(data) ? data : (data.results || []);

            ordenes
              .filter(o => {
                const estado = String(o.estado || '').toUpperCase();
                return !['COMPLETADA', 'ENTREGADA', 'CANCELADA', 'CERRADA'].includes(estado);
              })
              .forEach(o => {
                const estado = String(o.estado_display || o.estado || 'Asignada');
                notifs.push({
                  id: `tecnico-orden-${o.id}-${estado}`,
                  type: 'mantenimiento',
                  title: 'Orden de reparación asignada',
                  detail: `Orden #${o.id} · ${estado}`,
                  time: o.fecha_actualizacion || o.fecha_creacion || o.created_at || new Date().toISOString(),
                  link: `${basePath}/ordenes`,
                });
              });
          }
        }

        if (!mostrarGestion || esAdministrador) {
          const mensajesResp = await fetch(`${API_URL}/mensajeria/messages/`, { headers }).catch(() => null);
          if (mensajesResp && mensajesResp.ok) {
            const data = await mensajesResp.json();
            const mensajes = Array.isArray(data) ? data : (data.results || []);

            mensajes
              .filter(m => {
                if (m.is_read === true) return false;
                const senderId = typeof m.sender === 'object' ? m.sender?.id : (m.sender_id ?? m.sender);
                return senderId !== usuario.id;
              })
              .forEach(m => {
                const texto = String(m.content || '').trim();
                const resumen = texto.length > 65 ? `${texto.slice(0, 65)}...` : (texto || 'Tienes un mensaje nuevo en soporte');
                notifs.push({
                  id: `soporte-msg-${m.id}`,
                  type: 'mensaje',
                  title: 'Nuevo mensaje de soporte',
                  detail: resumen,
                  time: m.timestamp || m.created_at || new Date().toISOString(),
                  link: `${basePath}/soporte`,
                });
              });
          }
        }

        if (!isMounted) return;

        const eliminadasSet = obtenerEliminadasActuales();
        const visibles = notifs.filter(n => !eliminadasSet.has(n.id));
        const visibleIds = visibles.map(n => n.id);

        if (!isInitial) {
          const prevIds = prevNotifsRef.current;
          const nuevas = visibles.filter(n => !prevIds.includes(n.id));

          if (nuevas.length > 0) {
            const audio = new Audio('https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3?filename=bell-notification-9585.mp3');
            audio.volume = 1.0;
            audio.play().catch(() => {});
          }
        }

        prevNotifsRef.current = visibleIds;
        setNotificaciones(visibles);
      } catch (error) {
        console.error('Error al cargar notificaciones', error);
      }
    };

    fetchNotificaciones(true);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchNotificaciones(false);
      }
    }, 10000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [userRole, usuario?.id, basePath, isDashboard, mostrarGestion, esAdministrador]);

  const actualizarLeidas = (nuevasLeidas) => {
    setLeidasIds(nuevasLeidas);
    if (usuario?.id) {
      localStorage.setItem(`nexus_notif_leidas_${usuario.id}`, JSON.stringify(nuevasLeidas));
    }
  };

  const actualizarEliminadas = (nuevasEliminadas) => {
    eliminadasRef.current = nuevasEliminadas;
    setEliminadasIds(nuevasEliminadas);
    if (usuario?.id) {
      localStorage.setItem(`nexus_notif_eliminadas_${usuario.id}`, JSON.stringify(nuevasEliminadas));
    }
  };

  const marcarTodasComoLeidas = (e) => {
    if (e) e.stopPropagation();
    const allIds = [...new Set([...leidasIds, ...notificaciones.map(n => n.id)])];
    actualizarLeidas(allIds);
  };

  const marcarIndividualComoLeida = (id, e) => {
    if (e) e.stopPropagation();
    if (!leidasIds.includes(id)) {
      const nuevasLeidas = [...leidasIds, id];
      actualizarLeidas(nuevasLeidas);
    }
  };

  const eliminarNotificacion = (id, e) => {
    e.stopPropagation();
    prevNotifsRef.current = prevNotifsRef.current.filter(prevId => prevId !== id);
    setNotificaciones(prev => prev.filter(notif => notif.id !== id));

    const nuevasEliminadas = [...new Set([...eliminadasRef.current, ...eliminadasIds, id])];
    actualizarEliminadas(nuevasEliminadas);

    if (!leidasIds.includes(id)) {
      const nuevasLeidas = [...leidasIds, id];
      actualizarLeidas(nuevasLeidas);
    }
  };

  const limpiarTodasNotificaciones = (e) => {
    if (e) e.stopPropagation();
    const idsAEliminar = notificaciones.map(n => n.id);
    const setEliminadas = new Set(idsAEliminar);
    prevNotifsRef.current = prevNotifsRef.current.filter(prevId => !setEliminadas.has(prevId));
    setNotificaciones([]);

    const nuevasEliminadas = [...new Set([...eliminadasRef.current, ...eliminadasIds, ...idsAEliminar])];
    actualizarEliminadas(nuevasEliminadas);

    const allIds = [...new Set([...leidasIds, ...idsAEliminar])];
    actualizarLeidas(allIds);
  };

  const handleLinkClick = (link, notifId, e) => {
    e.preventDefault();
    marcarIndividualComoLeida(notifId, e);
    setIsNotifOpen(false);
    navigate(link);
  };

  const getTiempoRelativo = (fechaString) => {
    const fecha = new Date(fechaString);
    if (isNaN(fecha.getTime())) return 'Reciente';

    const diff = Math.floor((new Date() - fecha) / 1000);

    if (diff < 60) return `hace ${diff} seg`;
    if (diff < 3600) return `hace ${Math.floor(diff / 60)} min`;
    if (diff < 86400) return `hace ${Math.floor(diff / 3600)} h`;
    return `hace ${Math.floor(diff / 86400)} d`;
  };

  const getNotifStyle = (type) => {
    switch (type) {
      case 'aprobacion': return { Icon: ThumbsUp, color: 'var(--color-success)', bg: 'rgba(4, 201, 166, 0.1)' };
      case 'alerta': return { Icon: AlertTriangle, color: 'var(--color-danger)', bg: 'rgba(240, 37, 88, 0.1)' };
      case 'mantenimiento': return { Icon: Wrench, color: 'var(--color-warning)', bg: 'rgba(241, 190, 38, 0.1)' };
      case 'licencia': return { Icon: ShieldCheck, color: 'var(--color-info)', bg: 'rgba(45, 210, 246, 0.1)' };
      case 'mensaje': return { Icon: MessageSquare, color: 'var(--color-primary)', bg: 'var(--primary-soft)' };
      default: return { Icon: Bell, color: 'var(--text-light)', bg: 'rgba(0,0,0,0.05)' };
    }
  };

  const notificacionesOrdenadas = [...notificaciones].sort((a, b) => new Date(b.time) - new Date(a.time));

  const notificacionesFiltradas = notificacionesOrdenadas.filter(notif => {
    const isLeida = leidasIds.includes(notif.id);
    if (filtroNotif === 'leidas') return isLeida;
    if (filtroNotif === 'no_leidas') return !isLeida;
    return true;
  });

  const notificacionesNoLeidas = notificaciones.filter(n => !leidasIds.includes(n.id));

  const linkStyle = (path) => ({
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: '600',
    padding: '10px 16px',
    borderRadius: '8px',
    color:
      location.pathname === path || hoveredPath === path
        ? 'var(--color-primary)'
        : 'var(--text-light)',
    background:
      location.pathname === path || hoveredPath === path
        ? 'var(--primary-soft)'
        : 'transparent',
    transition: 'all 0.2s ease',
    border: 'none',
    cursor: 'pointer',
  });

  const dropdownStyle = {
    position: 'absolute',
    top: '100%',
    left: 0,
    background: 'var(--white)',
    border: '1px solid var(--light-gray)',
    borderRadius: '8px',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    padding: '10px',
    minWidth: '220px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    zIndex: 1001,
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsServicesOpen(false);
      setHoveredPath(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [location.key]);

  useEffect(() => {
    if (!isServicesOpen) return;

    const manejarClickExterno = (evento) => {
      if (servicesMenuRef.current && !servicesMenuRef.current.contains(evento.target)) {
        setIsServicesOpen(false);
        setHoveredPath(null);
      }
    };

    const manejarTeclado = (evento) => {
      if (evento.key === 'Escape') {
        setIsServicesOpen(false);
        setHoveredPath(null);
      }
    };

    document.addEventListener('pointerdown', manejarClickExterno);
    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('pointerdown', manejarClickExterno);
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [isServicesOpen]);

  const toggleServicesMenu = () => {
    setIsServicesOpen(anterior => !anterior);
    setIsNotifOpen(false);
    setIsUserOpen(false);
    setIsCatalogOpen(false);
  };

  const toggleCatalogMenu = () => {
    setIsCatalogOpen(anterior => !anterior);
    setIsNotifOpen(false);
    setIsUserOpen(false);
    setIsServicesOpen(false);
  };

  const toggleUserMenu = () => {
    setIsUserOpen(anterior => !anterior);
    setIsNotifOpen(false);
    setIsServicesOpen(false);
    setIsCatalogOpen(false);
  };

  const cerrarMenus = () => {
    setIsNotifOpen(false);
    setIsServicesOpen(false);
    setIsCatalogOpen(false);
    setIsUserOpen(false);
    setHoveredPath(null);
  };

  const handleLogout = () => {
    cerrarMenus();
    cerrarSesion();
    navigate('/login');
  };

  const filterBtnStyle = (isActive) => ({
    background: isActive ? 'var(--primary-soft)' : 'none',
    border: 'none',
    color: isActive ? 'var(--color-primary)' : 'var(--text-light)',
    fontSize: '11px',
    fontWeight: 'bold',
    padding: '4px 8px',
    borderRadius: '4px',
    cursor: 'pointer',
    transition: 'all 0.2s'
  });

  const publicLinkStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  };

  const renderPublicLink = (item) => {
    const Icono = item.icono;

    if (item.submenu) {
      if (isLanding) {
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="nav-link"
            style={publicLinkStyle}
          >
            <Icono size={16} />
            {item.label}
          </a>
        );
      }

      const isCatalogActive = item.submenu.some(sub => location.pathname === sub.dedicatedPath);
      const isResalted = isCatalogActive || isCatalogOpen || hoveredPath === item.id;

      return (
        <div key={item.id} ref={catalogMenuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={toggleCatalogMenu}
            onMouseEnter={() => setHoveredPath(item.id)}
            onMouseLeave={() => setHoveredPath(null)}
            aria-expanded={isCatalogOpen}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
              fontFamily: 'inherit',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              color: isResalted ? 'var(--color-primary)' : 'var(--color-dark)',
              transition: 'color 0.2s ease',
            }}
          >
            <Icono size={16} />
            {item.label}
            <ChevronDown
              size={14}
              style={{
                transform: isCatalogOpen ? 'rotate(180deg)' : 'none',
                transition: 'all 0.3s',
              }}
            />
          </button>

          {isCatalogOpen && (
            <div style={dropdownStyle}>
              {item.submenu.map(sub => {
                const SubIcono = sub.icono;
                return (
                  <Link
                    key={sub.id}
                    to={sub.dedicatedPath}
                    style={linkStyle(sub.dedicatedPath)}
                    onClick={cerrarMenus}
                    onMouseEnter={() => setHoveredPath(sub.dedicatedPath)}
                    onMouseLeave={() => setHoveredPath(null)}
                  >
                    <SubIcono size={16} />
                    {sub.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (isLanding) {
      return (
        <a
          key={item.id}
          href={`#${item.id}`}
          className="nav-link"
          style={publicLinkStyle}
        >
          <Icono size={16} />
          {item.label}
        </a>
      );
    }

    if (item.dedicatedPath) {
      return (
        <Link
          key={item.id}
          to={item.dedicatedPath}
          className="nav-link"
          style={publicLinkStyle}
        >
          <Icono size={16} />
          {item.label}
        </Link>
      );
    }

    return (
      <Link
        key={item.id}
        to={`/#${item.id}`}
        className="nav-link"
        style={publicLinkStyle}
      >
        <Icono size={16} />
        {item.label}
      </Link>
    );
  };

  const renderRoleLink = (opcion) => {
    const Icono = opcion.icono;
    const rutaCompleta = `${basePath}/${opcion.ruta}`;

    return (
      <Link
        key={opcion.ruta}
        to={rutaCompleta}
        style={linkStyle(rutaCompleta)}
        onClick={cerrarMenus}
        onMouseEnter={() => setHoveredPath(rutaCompleta)}
        onMouseLeave={() => setHoveredPath(null)}
      >
        <Icono size={16} />
        {opcion.nombre}
      </Link>
    );
  };

  return (
    <>
      <style>{`
        .custom-scroll::-webkit-scrollbar {
            width: 6px;
        }
        .custom-scroll::-webkit-scrollbar-track {
            background: transparent;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
            background: var(--primary-shadow);
            border-radius: 10px;
        }
        .custom-scroll::-webkit-scrollbar-thumb:hover {
            background: var(--color-primary);
        }
        .custom-scroll {
            scrollbar-width: thin;
            scrollbar-color: var(--primary-shadow) transparent;
        }
      `}</style>
      <nav className="navbar">
        <Link
          to={isDashboard ? inicioPanel : '/'}
          onClick={cerrarMenus}
          style={{
            display: 'flex',
            alignItems: 'center',
            textDecoration: 'none',
          }}
        >
          <img
            src={isLight
              ? 'https://storage.googleapis.com/cursopractica-imagenes-2026/img-logos/Logo_modo_claro.png'
              : 'https://storage.googleapis.com/cursopractica-imagenes-2026/img-logos/Logo_modo_oscuro.png'}
            alt="4 Nexus Logo"
            style={{
              height: '45px',
              objectFit: 'contain'
            }}
          />
        </Link>

        <div
          className="nav-links"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '30px',
          }}
        >
          {!isDashboard ? (
            <>
              {publicNavItems.map(renderPublicLink)}
            </>
          ) : (
            <>
              <Link
                to={inicioPanel}
                style={linkStyle(basePath)}
                onClick={cerrarMenus}
                onMouseEnter={() => setHoveredPath(basePath)}
                onMouseLeave={() => setHoveredPath(null)}
              >
                <LayoutDashboard size={18} />
                Dashboard
              </Link>

              <div ref={servicesMenuRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  onClick={toggleServicesMenu}
                  onMouseEnter={() => setHoveredPath('services')}
                  onMouseLeave={() => setHoveredPath(null)}
                  style={linkStyle('services')}
                  aria-expanded={isServicesOpen}
                >
                  {configuracionMenu.titulo}
                  <ChevronDown
                    size={16}
                    style={{
                      transform: isServicesOpen ? 'rotate(180deg)' : 'none',
                      transition: 'all 0.3s',
                    }}
                  />
                </button>

                {isServicesOpen && (
                  <div style={dropdownStyle}>
                    {configuracionMenu.opciones.map(renderRoleLink)}
                  </div>
                )}
              </div>

              {(!mostrarGestion || esAdministrador) && (
                <Link
                  to={`${basePath}/soporte`}
                  style={linkStyle(`${basePath}/soporte`)}
                  onClick={cerrarMenus}
                  onMouseEnter={() => setHoveredPath(`${basePath}/soporte`)}
                  onMouseLeave={() => setHoveredPath(null)}
                >
                  <Headset size={18} />
                  Soporte
                </Link>
              )}
            </>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '15px',
          }}
        >
          {!isDashboard && (
            <button
              onClick={toggleTheme}
              onMouseEnter={() => setIsThemeHovered(true)}
              onMouseLeave={() => setIsThemeHovered(false)}
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                background: isThemeHovered ? 'var(--primary-soft)' : 'var(--bg-color)',
                border: isThemeHovered ? '1px solid var(--color-primary)' : '1px solid var(--light-gray)',
                color: isThemeHovered ? 'var(--color-primary)' : 'var(--color-dark)',
                padding: 0
              }}
              title={isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
            >
              {isLight ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          )}

          {usuario && panelesDisponibles.some(panel => panel.id === 'cliente') && (
            <Link
              to="/cliente/carrito"
              title="Mi carrito"
              style={{
                width: '40px', height: '40px', borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center', position: 'relative',
                background: 'var(--bg-color)', border: '1px solid var(--light-gray)',
                color: 'var(--color-dark)', textDecoration: 'none',
              }}
            >
              <ShoppingCart size={18} />
              {cantidadArticulos > 0 && (
                <span style={{
                  position: 'absolute', top: '-4px', right: '-4px', background: 'var(--color-primary)',
                  color: 'white', fontSize: '10px', fontWeight: 'bold', minWidth: '18px', height: '18px',
                  padding: '0 4px', borderRadius: '9px', display: 'flex', alignItems: 'center',
                  justifyContent: 'center',
                }}>
                  {cantidadArticulos}
                </span>
              )}
            </Link>
          )}

          {isDashboard && (
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => {
                  setIsNotifOpen(anterior => !anterior);
                  setIsServicesOpen(false);
                  setIsCatalogOpen(false);
                  setIsUserOpen(false);
                }}
                style={{
                  width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', transition: 'all 0.2s ease', padding: 0,
                  background: isNotifOpen ? 'var(--primary-soft)' : 'var(--bg-color)',
                  border: isNotifOpen ? '1px solid var(--color-primary)' : '1px solid var(--light-gray)',
                  color: isNotifOpen ? 'var(--color-primary)' : 'var(--color-dark)',
                  position: 'relative'
                }}
              >
                <Bell size={18} />
                {notificacionesNoLeidas.length > 0 && (
                  <span style={{
                    position: 'absolute', top: '2px', right: '2px', background: 'var(--color-danger)',
                    color: 'white', fontSize: '10px', fontWeight: 'bold', width: '16px', height: '16px',
                    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    {notificacionesNoLeidas.length}
                  </span>
                )}
              </button>

              {isNotifOpen && (
                <div style={{ ...dropdownStyle, left: 'auto', right: 0, width: '380px', padding: '0' }}>
                  <div style={{ padding: '16px', borderBottom: '1px solid var(--light-gray)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <h3 style={{ margin: 0, fontSize: '14px', color: 'var(--color-dark)' }}>Notificaciones</h3>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        {notificacionesNoLeidas.length > 0 && (
                          <button onClick={marcarTodasComoLeidas} style={{ background: 'none', border: 'none', color: 'var(--color-primary)', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                            Marcar leídas
                          </button>
                        )}
                        {notificaciones.length > 0 && (
                          <button onClick={limpiarTodasNotificaciones} style={{ background: 'none', border: 'none', color: 'gray', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer' }}>
                            Limpiar
                          </button>
                        )}
                        <button onClick={() => setIsNotifOpen(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-light)', display: 'flex', padding: '2px' }}>
                          <X size={18} />
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '4px', borderBottom: '1px', paddingBottom: '8px' }}>
                      <button onClick={() => setFiltroNotif('todas')} style={filterBtnStyle(filtroNotif === 'todas')}>Todas</button>
                      <button onClick={() => setFiltroNotif('no_leidas')} style={filterBtnStyle(filtroNotif === 'no_leidas')}>No leídas</button>
                      <button onClick={() => setFiltroNotif('leidas')} style={filterBtnStyle(filtroNotif === 'leidas')}>Leídas</button>
                    </div>
                  </div>
                  <div className="custom-scroll" style={{ maxHeight: '350px', overflowY: 'auto', paddingRight: '4px' }}>
                    {notificacionesFiltradas.length === 0 ? (
                      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-light)', fontSize: '13px' }}>
                        No hay notificaciones para mostrar.
                      </div>
                    ) : (
                      notificacionesFiltradas.map(notif => {
                        const isLeida = leidasIds.includes(notif.id);
                        const { Icon: NotifIcon, color: iconColor, bg: iconBg } = getNotifStyle(notif.type);
                        return (
                          <div key={notif.id} style={{ padding: '16px', borderBottom: '1px solid var(--light-gray)', backgroundColor: isLeida ? 'var(--white)' : 'var(--primary-soft)', opacity: isLeida ? 0.7 : 1, display: 'flex', gap: '12px' }}>
                            <div style={{ background: iconBg, color: iconColor, width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                              <NotifIcon size={18} />
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                                <p style={{ margin: 0, fontSize: '13px', fontWeight: 'bold', color: isLeida ? 'var(--text-light)' : 'var(--color-dark)' }}>
                                  {notif.title}
                                </p>
                                <span style={{ fontSize: '11px', color: 'var(--text-light)', flexShrink: 0, marginLeft: '8px' }}>
                                  {getTiempoRelativo(notif.time)}
                                </span>
                              </div>
                              <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-light)', marginBottom: '8px' }}>
                                {notif.detail}
                              </p>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <button
                                  onClick={(e) => handleLinkClick(notif.link, notif.id, e)}
                                  style={{ fontSize: '12px', color: 'var(--color-primary)', fontWeight: 'bold', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                                >
                                  Ver detalle
                                </button>
                                <div style={{ display: 'flex', gap: '4px' }}>
                                  {!isLeida && (
                                    <button
                                      onClick={(e) => marcarIndividualComoLeida(notif.id, e)}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-success)', padding: '4px' }}
                                      title="Marcar como leída"
                                    >
                                      <Check size={16} />
                                    </button>
                                  )}
                                  <button
                                    onClick={(e) => eliminarNotificacion(notif.id, e)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'gray', padding: '4px' }}
                                    title="Eliminar notificación"
                                  >
                                    <Trash2 size={16} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {!isDashboard ? (
            <Link to={usuario ? inicioPanel : '/login'}>
              <Button
                variant="outline-dark"
                size="sm"
              >
                {usuario ? 'Ir a mi panel' : 'Acceso usuarios'}
              </Button>
            </Link>
          ) : (
            <div ref={userMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={toggleUserMenu}
                onMouseEnter={() => setHoveredPath('user')}
                onMouseLeave={() => setHoveredPath(null)}
                aria-expanded={isUserOpen}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  background: hoveredPath === 'user' ? 'var(--primary-soft)' : 'var(--bg-color)',
                  border: hoveredPath === 'user' ? '1px solid var(--color-primary)' : '1px solid var(--light-gray)',
                  padding: '4px 16px 4px 6px',
                  borderRadius: '24px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    background: usuario?.foto_perfil_url ? 'transparent' : 'var(--btn-gradient)',
                    color: 'white',
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 'bold',
                    fontSize: '18px',
                    textTransform: 'uppercase',
                    overflow: 'hidden',
                    flexShrink: 0
                  }}
                >
                  {usuario?.foto_perfil_url ? (
                    <img
                      src={usuario.foto_perfil_url}
                      alt="Foto de perfil"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    (usuario?.first_name || userRole).charAt(0)
                  )}
                </div>

                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 'bold',
                    color: hoveredPath === 'user' ? 'var(--color-primary)' : 'var(--color-dark)',
                    textTransform: 'capitalize',
                  }}
                >
                  {usuario?.first_name || userRole}
                </span>

                <ChevronDown
                  size={16}
                  color={hoveredPath === 'user' ? 'var(--color-primary)' : 'var(--text-light)'}
                  style={{
                    transform: isUserOpen ? 'rotate(180deg)' : 'none',
                    transition: 'all 0.3s',
                  }}
                />
              </button>

              {isUserOpen && (
                <div
                  style={{
                    ...dropdownStyle,
                    left: 'auto',
                    right: 0,
                  }}
                >
                  {panelesDisponibles.length > 1 && (
                    <>
                      <span style={{
                        padding: '8px 16px',
                        fontSize: '12px',
                        color: 'var(--text-light)'
                      }}>
                        Cambiar panel de trabajo
                      </span>

                      {panelesDisponibles.map(panel => (
                        <Link
                          key={panel.id}
                          to={panel.ruta}
                          onClick={cerrarMenus}
                          style={linkStyle(panel.ruta)}
                        >
                          {panel.id === userRole
                            ? <Check size={16} />
                            : <LayoutDashboard size={16} />}
                          {panel.nombre}
                        </Link>
                      ))}

                      <hr style={{
                        border: 'none',
                        borderTop: '1px solid var(--light-gray)'
                      }} />
                    </>
                  )}

                  <Link
                    to={`${basePath}/perfil`}
                    style={linkStyle(`${basePath}/perfil`)}
                    onClick={cerrarMenus}
                    onMouseEnter={() => setHoveredPath(`${basePath}/perfil`)}
                    onMouseLeave={() => setHoveredPath(null)}
                  >
                    <User size={16} />
                    Mi Perfil
                  </Link>

                  <button
                    onClick={(e) => { e.stopPropagation(); toggleTheme(); }}
                    onMouseEnter={() => setHoveredPath('theme-toggle')}
                    onMouseLeave={() => setHoveredPath(null)}
                    style={linkStyle('theme-toggle')}
                  >
                    {isLight ? <Moon size={16} /> : <Sun size={16} />}
                    {isLight ? 'Modo Oscuro' : 'Modo Claro'}
                  </button>

                  {usuario && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsUserOpen(false);
                        setIsDesignModalOpen(true);
                      }}
                      onMouseEnter={() => setHoveredPath('design-modal')}
                      onMouseLeave={() => setHoveredPath(null)}
                      style={linkStyle('design-modal')}
                    >
                      <Palette size={16} />
                      Diseño
                    </button>
                  )}

                  <hr
                    style={{
                      border: 'none',
                      borderTop: '1px solid var(--light-gray)',
                      margin: '5px 0',
                    }}
                  />

                  <button
                    type="button"
                    onClick={handleLogout}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: 'none',
                      border: 'none',
                      padding: '10px 16px',
                      fontSize: '14px',
                      fontWeight: '600',
                      color: 'var(--color-danger)',
                      cursor: 'pointer',
                      borderRadius: '8px',
                      textAlign: 'left',
                      width: '100%',
                      transition: 'all 0.2s',
                    }}
                    onMouseEnter={(evento) => {
                      evento.currentTarget.style.background = 'rgba(240, 37, 88, 0.05)';
                    }}
                    onMouseLeave={(evento) => {
                      evento.currentTarget.style.background = 'none';
                    }}
                  >
                    <LogOut size={16} />
                    Cerrar Sesión
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      <Modal
        isOpen={isDesignModalOpen}
        onClose={() => setIsDesignModalOpen(false)}
        title="Aspecto de componentes"
        style={{ width: '860px', maxWidth: '95vw', maxHeight: 'none', overflow: 'visible' }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', overflow: 'visible' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <p style={{ margin: 0, fontSize: '12px', color: 'var(--text-light)' }}>
              Selecciona el estilo de color para botones y componentes.
            </p>
            <Button
              variant="outline-dark"
              size="sm"
              onClick={toggleTheme}
              style={{
                width: '130px',
                justifyContent: 'center',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 12px',
                flexShrink: 0,
                whiteSpace: 'nowrap',
              }}
            >
              {isLight ? <Moon size={13} /> : <Sun size={13} />}
              {isLight ? 'Modo Oscuro' : 'Modo Claro'}
            </Button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
              gap: '10px',
            }}
          >
            {paletasDisponibles.map((p) => {
              const seleccionada = paletaActiva === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => seleccionarPaleta(p.id)}
                  style={{
                    background: 'var(--bg-color)',
                    border: seleccionada ? `2px solid ${p.acento}` : '1px solid var(--light-gray)',
                    borderRadius: '10px',
                    padding: '8px 10px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    textAlign: 'left',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <div
                    style={{
                      width: '100%',
                      height: '28px',
                      borderRadius: '6px',
                      background: p.preview,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      padding: '4px 6px',
                    }}
                  >
                    {seleccionada && (
                      <span
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: 'rgba(0, 0, 0, 0.28)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Check size={11} color="#ffffff" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: 'var(--color-dark)',
                        lineHeight: '1.2',
                      }}
                    >
                      {p.nombre}
                    </span>
                    <span
                      style={{
                        width: '9px',
                        height: '9px',
                        borderRadius: '50%',
                        background: p.acento,
                        flexShrink: 0,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '4px' }}>
            <Button variant="primary" size="sm" onClick={() => setIsDesignModalOpen(false)}>
              Listo
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default Navbar;