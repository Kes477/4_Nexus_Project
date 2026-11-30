import { useState, useEffect } from 'react';
import ActivarCuenta from './pages/ActivarCuenta';
import { Routes, Route } from 'react-router-dom';
import RutaProtegida from './components/auth/RutaProtegida';
import { useSesion } from './hooks/useSesion';

import { PERMISOS, PERMISOS_PANEL_GESTION } from './config/permisos';

// PÁGINAS PÚBLICAS
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import SeleccionarPanel from './pages/SeleccionarPanel';
import Catalog from './pages/Catalog';
import Suscription from './pages/Suscription';
import Services from './pages/Services';
import FormularioContacto from './pages/FormularioContacto';
import Facebook from './pages/Facebook';
import Instagram from './pages/Instagram';
import LinkedIn from './pages/LinkedIn';
import NotFound from './pages/NotFound';
import Offline from './pages/Offline';

// LAYOUTS
import { ClienteLayout } from './layouts/ClienteLayout';
import AdminLayout from './layouts/AdminLayout';
import { PilotoLayout } from './layouts/PilotoLayout';
import TecnicoLayout from './layouts/TecnicoLayout';

// PÁGINAS DEL CLIENTE
import { ClienteDashboard } from './pages/cliente/ClienteDashboard';
import { ClienteSuscripciones } from './pages/cliente/ClienteSuscripciones';
import { ClienteDrones } from './pages/cliente/ClienteDrones';
import ClientePerfil from './pages/cliente/ClientePerfil';
import ClienteServicios from './pages/cliente/ClienteServicios';
import ClienteHistorial from './pages/cliente/ClienteHistorial';
import ClienteSoporte from './pages/cliente/ClienteSoporte';
import ClienteEquipos from './pages/cliente/ClienteEquipos';
import ClienteCarrito from './pages/cliente/ClienteCarrito';
import ClienteCheckout from './pages/cliente/ClienteCheckout';
import ClientePedidos from './pages/cliente/ClientePedidos';
import ClienteReparaciones from './pages/cliente/ClienteReparaciones';
import HistorialReparaciones from './pages/cliente/HistorialReparaciones';
import ClienteAlquilar from './pages/cliente/ClienteAlquilar';

// PÁGINAS DEL ADMINISTRADOR
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsuarios from './pages/admin/AdminUsuarios';
import AdminRoles from './pages/admin/AdminRoles';
import AdminInventario from './pages/admin/AdminInventario';
import AdminPrecios from './pages/admin/AdminPrecios';
import AdminOperaciones from './pages/admin/AdminOperaciones';
import AdminReparaciones from './pages/admin/AdminReparaciones';
import AdminHistorial from './pages/admin/AdminHistorial';
import AdminSoporte from './pages/admin/AdminSoporte';
import AdminPerfil from './pages/admin/AdminPerfil';
import AdminConfigCarga from './pages/admin/AdminConfigCarga';
import AdminCheckout from './pages/admin/AdminCheckout';
import AdminTracking from './pages/admin/AdminTracking';
import AdminReportes from './pages/admin/AdminReportes';

// PÁGINAS DEL PILOTO
import PilotoDashboard from './pages/piloto/PilotoDashboard';
import PilotoMisiones from './pages/piloto/PilotoMisiones';
import PilotoBitacora from './pages/piloto/PilotoBitacora';
import PilotoFacturacion from './pages/piloto/PilotoFacturacion';
import PilotoHistorial from './pages/piloto/PilotoHistorial';
import PilotoSoporte from './pages/piloto/PilotoSoporte';
import PilotoPerfil from './pages/piloto/PilotoPerfil';

// PÁGINAS DEL TÉCNICO
import TecnicoDashboard from './pages/tecnico/TecnicoDashboard';
import TecnicoOrdenes from './pages/tecnico/TecnicoOrdenes';
import TecnicoPerfil from './pages/tecnico/TecnicoPerfil';
import TecnicoSoporte from './pages/tecnico/TecnicoSoporte';

// COMPONENTE PRINCIPAL
function App() {
  const { cerrarSesion } = useSesion();

  // --- LÓGICA DE DETECCIÓN DE RED ---
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Si no hay internet, mostramos la pantalla de Offline
  if (!isOnline) {
    return <Offline />;
  }

  return (
    <Routes>
      {/* RUTAS PÚBLICAS */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/activar-cuenta" element={<ActivarCuenta />} />
      <Route path="/catalog" element={<Catalog />} />
      <Route path="/suscription" element={<Suscription />} />
      <Route path="/services" element={<Services />} />
      <Route path="/formulario-contacto" element={<FormularioContacto />} />
      <Route path="/facebook" element={<Facebook />} />
      <Route path="/instagram" element={<Instagram />} />
      <Route path="/linkedin" element={<LinkedIn />} />

      {/* SELECCIÓN DE PANEL (PROTEGIDA) */}
      <Route
        path="/seleccionar-panel"
        element={
          <RutaProtegida>
            <SeleccionarPanel />
          </RutaProtegida>
        }
      />

      {/* RUTAS PRIVADAS DEL CLIENTE */}
      <Route element={<RutaProtegida rol="cliente" />}>
        <Route path="/cliente" element={<ClienteLayout />}>
          <Route index element={<ClienteDashboard />} />
          <Route path="suscripciones" element={<ClienteSuscripciones />} />
          <Route path="drones" element={<ClienteDrones />} />
          <Route path="servicios" element={<ClienteServicios />} />
          <Route path="historial" element={<ClienteHistorial />} />
          <Route path="alquilar" element={<ClienteAlquilar />} />
          <Route path="soporte" element={<ClienteSoporte />} />
          <Route path="perfil" element={<ClientePerfil onLogout={cerrarSesion} />} />
          <Route path="equipos" element={<ClienteEquipos />} />
          <Route path="reparaciones" element={<ClienteReparaciones />} />
          <Route path="historial-reparaciones" element={<HistorialReparaciones />} />
          <Route path="carrito" element={<ClienteCarrito />} />
          <Route path="checkout" element={<ClienteCheckout />} />
          <Route path="pedidos" element={<ClientePedidos />} />
        </Route>
      </Route>

      {/* RUTAS PRIVADAS DEL ADMINISTRADOR */}
      <Route
        element={
          <RutaProtegida
            rol="admin"
            permisos={PERMISOS_PANEL_GESTION}
            rolOPermisos={true}
          />
        }
      >
        <Route path="/admin" element={<AdminLayout />}>
          <Route
            index
            element={
              <RutaProtegida rol="admin">
                <AdminDashboard />
              </RutaProtegida>
            }
          />
          <Route
            path="inventario"
            element={
              <RutaProtegida
                permisos={[
                  'inventario.view_almacen',
                  'inventario.view_inventario',
                  'inventario.view_movimientoinventario',
                  'inventario.view_estadodron',
                ]}
              >
                <AdminInventario />
              </RutaProtegida>
            }
          />
          <Route
            path="roles"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_ROLES}>
                <AdminRoles />
              </RutaProtegida>
            }
          />
          <Route
            path="usuarios"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_USUARIOS}>
                <AdminUsuarios />
              </RutaProtegida>
            }
          />
          <Route
            path="precios"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_PRODUCTOS}>
                <AdminPrecios />
              </RutaProtegida>
            }
          />
          <Route
            path="historial"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_HISTORIAL}>
                <AdminHistorial />
              </RutaProtegida>
            }
          />
          <Route
            path="soporte"
            element={
              <RutaProtegida rol="admin">
                <AdminSoporte />
              </RutaProtegida>
            }
          />
          <Route path="perfil" element={<AdminPerfil onLogout={cerrarSesion} />} />
          <Route
            path="operaciones"
            element={
              <RutaProtegida rol="admin">
                <AdminOperaciones />
              </RutaProtegida>
            }
          />
          <Route
            path="operaciones/config-carga"
            element={
              <RutaProtegida rol="admin">
                <AdminConfigCarga />
              </RutaProtegida>
            }
          />
          <Route
            path="operaciones/checkout"
            element={
              <RutaProtegida rol="admin">
                <AdminCheckout />
              </RutaProtegida>
            }
          />
          <Route
            path="operaciones/tracking"
            element={
              <RutaProtegida rol="admin">
                <AdminTracking />
              </RutaProtegida>
            }
          />
          <Route
            path="reparaciones"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_REPARACIONES}>
                <AdminReparaciones />
              </RutaProtegida>
            }
          />
          <Route
            path="reportes"
            element={
              <RutaProtegida permiso={PERMISOS.CONSULTAR_REPORTES}>
                <AdminReportes />
              </RutaProtegida>
            }
          />
        </Route>
      </Route>

      {/* RUTAS PRIVADAS DEL PILOTO */}
      <Route element={<RutaProtegida rol="piloto" />}>
        <Route path="/piloto" element={<PilotoLayout />}>
          <Route index element={<PilotoDashboard />} />
          <Route path="misiones" element={<PilotoMisiones />} />
          <Route path="bitacora" element={<PilotoBitacora />} />
          <Route path="facturacion" element={<PilotoFacturacion />} />
          <Route path="historial" element={<PilotoHistorial />} />
          <Route path="soporte" element={<PilotoSoporte />} />
          <Route path="perfil" element={<PilotoPerfil onLogout={cerrarSesion} />} />
        </Route>
      </Route>

      {/* RUTAS PRIVADAS DEL TÉCNICO */}
      <Route element={<RutaProtegida rol="tecnico" />}>
        <Route path="/tecnico" element={<TecnicoLayout />}>
          <Route index element={<TecnicoDashboard />} />
          <Route index element={<TecnicoOrdenes />} />
          <Route path="ordenes" element={<TecnicoOrdenes />} />
          <Route path="soporte" element={<TecnicoSoporte />} />
          <Route path="perfil" element={<TecnicoPerfil onLogout={cerrarSesion} />} />
        </Route>
      </Route>

      {/* RUTA PARA ERRORES 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
