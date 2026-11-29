import { useSesion } from './useSesion';
import { PERMISOS } from '../config/permisos';

export default function usePermisosInventario() {

    const { tienePermiso } = useSesion();

    const consultarAlmacenes =
        tienePermiso(PERMISOS.CONSULTAR_ALMACENES);

    const consultarExistencias =
        tienePermiso(PERMISOS.CONSULTAR_EXISTENCIAS);

    const consultarMovimientos =
        tienePermiso(PERMISOS.CONSULTAR_MOVIMIENTOS);

    const consultarDrones =
        tienePermiso(PERMISOS.CONSULTAR_DRONES);

    return {
        consultarAlmacenes,
        consultarExistencias,
        consultarMovimientos,
        consultarDrones,

        registrarAlmacenes:
            consultarAlmacenes &&
            tienePermiso(PERMISOS.REGISTRAR_ALMACENES),

        editarAlmacenes:
            consultarAlmacenes &&
            tienePermiso(PERMISOS.EDITAR_ALMACENES),

        registrarExistencias:
            consultarExistencias &&
            consultarAlmacenes &&
            tienePermiso(PERMISOS.REGISTRAR_EXISTENCIAS),

        registrarEntradas:
            consultarExistencias &&
            tienePermiso(PERMISOS.REGISTRAR_ENTRADAS),

        ajustarInventario:
            consultarExistencias &&
            tienePermiso(PERMISOS.AJUSTAR_INVENTARIO),

        cambiarEstadoDrones:
            consultarDrones &&
            tienePermiso(PERMISOS.CAMBIAR_ESTADO_DRONES)
    };
}
