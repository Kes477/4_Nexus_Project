import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, User, LogOut, LayoutDashboard, FileText, CreditCard, Plane, MessageSquare, Navigation, Sun, Moon, Package, Wrench, Bell, Check, Trash2, X, AlertTriangle, ShieldCheck, ThumbsUp, ShoppingCart, Home, Users, Mail, History, Globe, Tag, Receipt, Star, ClipboardList, Workflow, BookOpen, Shield, BarChart3, } from 'lucide-react';

import { Button } from '../ui';
import { useSesion } from '../../hooks/useSesion';
import { obtenerPaneles } from '../../config/paneles';

import {
    PERMISOS_PANEL_GESTION,
    PERMISOS_MENU_ADMIN
} from '../../config/permisos';

import { useCarrito } from '../../hooks/useCarrito';
import { useTheme } from '../../context/useTheme';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const publicNavItems = [
  { id: 'inicio', label: 'Inicio', dedicatedPath: null, icono: Home },
  { id: 'nosotros', label: 'Nosotros', dedicatedPath: null, icono: Users },
  {
    id: 'catalogo',
    label: 'Catálogo',
    icono: Package,
    submenu: [
      { id: 'equipos', label: 'Drones', dedicatedPath: '/catalog', icono: Plane },
      { id: 'suscripciones', label: 'Suscripciones', dedicatedPath: '/suscription', icono: CreditCard },
      { id: 'servicios', label: 'Servicios', dedicatedPath: '/services', icono: Wrench },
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
      { ruta: 'servicios', nombre: 'Servicios', icono: FileText },
      { ruta: 'equipos', nombre: 'Mis equipos', icono: Package },
      { ruta: 'reparaciones', nombre: 'Mis reparaciones', icono: Wrench },
      { ruta: 'historial-reparaciones', nombre: 'Historial de reparaciones', icono: History },
      { ruta: 'historial', nombre: 'Historial de servicios', icono: History },
    ],
  },
  admin: {
    titulo: 'Gestión',
    rutaBase: '/admin',
    opciones: [
      { ruta: 'usuarios', nombre: 'Usuarios', icono: Users },
      { ruta: 'roles', nombre: 'Roles y permisos', icono: Shield },
      { ruta: 'operaciones', nombre: 'Productos', icono: Globe },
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

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const servicesMenuRef = useRef(null);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const catalogMenuRef = useRef(null);
  const [isUserOpen, setIsUserOpen] = useState(false);
  const userMenuRef = useRef(null);

  const [hoveredPath, setHoveredPath] = useState(null);
  const [isThemeHovered, setIsThemeHovered] = useState(false);

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [leidasIds, setLeidasIds] = useState([]);
  const [eliminadasIds, setEliminadasIds] = useState([]);
  const [filtroNotif, setFiltroNotif] = useState('todas');

  const prevMisionesRef = useRef([]);

  const { theme, toggleTheme } = useTheme();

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

  const isLight = theme === 'light';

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

      setTimeout(() => {
        if (isMounted) {
          setLeidasIds(parsedLeidas);
          setEliminadasIds(parsedEliminadas);
          setNotificaciones([]);
          prevMisionesRef.current = [];
        }
      }, 0);
    } else {
      setTimeout(() => {
        if (isMounted) {
          setLeidasIds([]);
          setEliminadasIds([]);
          setNotificaciones([]);
          prevMisionesRef.current = [];
        }
      }, 0);
    }

    return () => { isMounted = false; };
  }, [usuario?.id]);

  useEffect(() => {
    if (userRole !== 'piloto' || !usuario?.id) {
      const timer = setTimeout(() => setNotificaciones([]), 0);
      return () => clearTimeout(timer);
    }

    const fetchNotificaciones = async (isInitial = false) => {
      try {
        const token = localStorage.getItem('access_token');
        const response = await fetch(`${API_URL}/pilotos/misiones/?estado=PENDIENTE`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        let notifs = [];

        if (response.ok) {
          const data = await response.json();
          const misionesPendientes = Array.isArray(data) ? data : (data.results || []);

          const misMisiones = misionesPendientes.filter(m => {
             const pilotId = m.piloto_id || m.piloto || m.id_piloto;
             if (pilotId) return pilotId === usuario.id;
             return true;
          });

          notifs = misMisiones
            .filter(m => !eliminadasIds.includes(`mision-${m.id}`))
            .map(m => ({
              id: `mision-${m.id}`,
              type: 'aprobacion',
              title: 'Nueva misión asignada',
              detail: `${m.categoria} en ${m.ubicacion}`,
              time: m.fecha_creacion || new Date().toISOString(),
              link: `${basePath}/misiones?id=${m.id}`
            }));
        }

        if (!isInitial) {
          const prevIds = prevMisionesRef.current;
          const nuevasMisiones = notifs.filter(n => n.type === 'aprobacion' && !prevIds.includes(n.id));

          if (nuevasMisiones.length > 0) {
            const audio = new Audio('https://cdn.pixabay.com/download/audio/2021/08/04/audio_bb630cc098.mp3?filename=bell-notification-9585.mp3');
            audio.volume = 1.0;
            audio.play().catch(() => {});
          }
        }

        prevMisionesRef.current = notifs.filter(n => n.type === 'aprobacion').map(n => n.id);
        setNotificaciones(notifs);
      } catch (error) {
        console.error("Error al cargar notificaciones", error);
      }
    };

    fetchNotificaciones(true);

    const intervalId = setInterval(() => {
      fetchNotificaciones(false);
    }, 5000);

    return () => clearInterval(intervalId);
  }, [userRole, usuario?.id, basePath, eliminadasIds]);

  const actualizarLeidas = (nuevasLeidas) => {
    setLeidasIds(nuevasLeidas);
    if (usuario?.id) {
      localStorage.setItem(`nexus_notif_leidas_${usuario.id}`, JSON.stringify(nuevasLeidas));
    }
  };

  const actualizarEliminadas = (nuevasEliminadas) => {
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
    setNotificaciones(prev => prev.filter(notif => notif.id !== id));

    const nuevasEliminadas = [...new Set([...eliminadasIds, id])];
    actualizarEliminadas(nuevasEliminadas);

    if (!leidasIds.includes(id)) {
      const nuevasLeidas = [...leidasIds, id];
      actualizarLeidas(nuevasLeidas);
    }
  };

  const limpiarTodasNotificaciones = (e) => {
    if (e) e.stopPropagation();
    const idsAEliminar = notificaciones.map(n => n.id);
    const nuevasEliminadas = [...new Set([...eliminadasIds, ...idsAEliminar])];
    actualizarEliminadas(nuevasEliminadas);

    setNotificaciones([]);

    const allIds = [...new Set([...leidasIds, ...idsAEliminar])];
    actualizarLeidas(allIds);
  };

  const handleLinkClick = (link, notifId, e) => {
    e.preventDefault();
    marcarIndividualComoLeida(notifId, e);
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
      location.pathname === path
        ? 'rgba(4, 201, 166, 0.1)'
        : hoveredPath === path
          ? 'rgba(4, 201, 166, 0.05)'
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
    background: isActive ? 'rgba(4, 201, 166, 0.1)' : 'none',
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
            background: rgba(4, 201, 166, 0.3);
            border-radius: 10px;
        }
        .custom-scroll::-webkit-scrollbar-thumb:hover {
            background: rgba(4, 201, 166, 0.6);
        }
        .custom-scroll {
            scrollbar-width: thin;
            scrollbar-color: rgba(4, 201, 166, 0.3) transparent;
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
                  <MessageSquare size={18} />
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
                background: isThemeHovered ? 'rgba(4, 201, 166, 0.05)' : 'var(--bg-color)',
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
                  background: isNotifOpen ? 'rgba(4, 201, 166, 0.1)' : 'var(--bg-color)',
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
                          <div key={notif.id} style={{ padding: '16px', borderBottom: '1px solid var(--light-gray)', backgroundColor: isLeida ? 'var(--white)' : 'rgba(4, 201, 166, 0.02)', opacity: isLeida ? 0.7 : 1, display: 'flex', gap: '12px' }}>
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
                  background: hoveredPath === 'user' ? 'rgba(4, 201, 166, 0.05)' : 'var(--bg-color)',
                  border: hoveredPath === 'user' ? '1px solid var(--color-primary)' : '1px solid var(--light-gray)',
                  padding: '4px 16px 4px 6px',
                  borderRadius: '24px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    background: usuario?.foto_perfil_url ? 'transparent' : 'var(--color-primary)',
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
    </>
  );
};

export default Navbar;