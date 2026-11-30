export const PERMISOS = Object.freeze({
    ENTREGAR_ALQUILERES: "alquileres.entregar_alquiler",
    RECIBIR_ALQUILERES: "alquileres.recibir_alquiler",

    CONSULTAR_PEDIDOS: "ventas.view_pedido",
    CONSULTAR_ALQUILERES: "alquileres.view_alquiler",

    CONSULTAR_PILOTOS: "usuarios.view_piloto",
    CONSULTAR_SOLICITUDES_PILOTO: "usuarios.view_solicitudpiloto",
    APROBAR_SOLICITUDES_PILOTO: "usuarios.aprobar_solicitud_piloto",

    CONSULTAR_MISIONES: "pilotos.view_mision",
    EDITAR_MISIONES: "pilotos.change_mision",
    GESTIONAR_ESTADOS_MISION: "pilotos.gestionar_estado_mision",

    CONSULTAR_REPORTES: "reportes.consultar_reportes",
    EXPORTAR_REPORTES: "reportes.exportar_reportes",
    CONSULTAR_HISTORIAL: "usuarios.consultar_historial",
    EXPORTAR_HISTORIAL: "usuarios.exportar_historial",


    CONSULTAR_CATEGORIAS: "catalogo.view_categoria",
    CREAR_CATEGORIAS: "catalogo.add_categoria",
    EDITAR_CATEGORIAS: "catalogo.change_categoria",
    ELIMINAR_CATEGORIAS: "catalogo.delete_categoria",
    CONSULTAR_PRODUCTOS: "catalogo.view_producto",
    CREAR_PRODUCTOS: "catalogo.add_producto",
    EDITAR_PRODUCTOS: "catalogo.change_producto",
    ELIMINAR_PRODUCTOS: "catalogo.delete_producto",
    EDITAR_PRECIOS: "catalogo.change_precio_variante",
    CONSULTAR_ALMACENES: "inventario.view_almacen",
    REGISTRAR_ALMACENES: "inventario.add_almacen",
    EDITAR_ALMACENES: "inventario.change_almacen",
    CONSULTAR_EXISTENCIAS: "inventario.view_inventario",
    REGISTRAR_EXISTENCIAS: "inventario.add_inventario",
    REGISTRAR_ENTRADAS: "inventario.registrar_entrada",
    AJUSTAR_INVENTARIO: "inventario.ajustar_inventario",
    CONSULTAR_MOVIMIENTOS: "inventario.view_movimientoinventario",
    CONSULTAR_DRONES: "inventario.view_estadodron",
    CAMBIAR_ESTADO_DRONES: "inventario.change_estadodron",


    CONSULTAR_USUARIOS: "usuarios.view_usuario",
    REGISTRAR_USUARIOS: "usuarios.add_usuario",
    EDITAR_USUARIOS: "usuarios.change_usuario",
    GESTIONAR_ESTADOS: "usuarios.gestionar_estado_usuario",

    CONSULTAR_ROLES: "auth.view_group",
    CREAR_ROLES: "auth.add_group",
    EDITAR_ROLES: "auth.change_group",
    ELIMINAR_ROLES: "auth.delete_group",

    CONSULTAR_PERMISOS: "auth.view_permission",
    CONFIGURAR_PERMISOS: "usuarios.configurar_permisos_rol",
    ASIGNAR_ROLES: "usuarios.asignar_roles_usuario",

    CONSULTAR_REPARACIONES: "reparaciones.view_ordenservicio",
    CREAR_REPARACIONES: "reparaciones.add_ordenservicio",
    EDITAR_REPARACIONES: "reparaciones.change_ordenservicio",
    ASIGNAR_TECNICOS: "reparaciones.asignar_tecnico",
    GESTIONAR_ESTADOS_REPARACION: "reparaciones.gestionar_estado_orden",
    COTIZAR_REPARACIONES: "reparaciones.cotizar_orden",

});

export const PERMISOS_PANEL_GESTION = Object.freeze([
    PERMISOS.CONSULTAR_REPORTES,
    PERMISOS.CONSULTAR_HISTORIAL,
    PERMISOS.CONSULTAR_PRODUCTOS,
    PERMISOS.CONSULTAR_ALMACENES,
    PERMISOS.CONSULTAR_EXISTENCIAS,
    PERMISOS.CONSULTAR_MOVIMIENTOS,
    PERMISOS.CONSULTAR_DRONES,

    PERMISOS.CONSULTAR_USUARIOS,
    PERMISOS.CONSULTAR_ROLES,
    PERMISOS.CONSULTAR_REPARACIONES,
]);

export const PERMISOS_MENU_ADMIN = Object.freeze({
    reportes: PERMISOS.CONSULTAR_REPORTES,
    historial: PERMISOS.CONSULTAR_HISTORIAL,
    precios: PERMISOS.CONSULTAR_PRODUCTOS,

    usuarios: PERMISOS.CONSULTAR_USUARIOS,

    roles: PERMISOS.CONSULTAR_ROLES,

    reparaciones: PERMISOS.CONSULTAR_REPARACIONES,

});


// Etiquetas visibles de los permisos

export const ETIQUETAS_PERMISOS = Object.freeze({
    [PERMISOS.ENTREGAR_ALQUILERES]: "Entregar alquileres",
    [PERMISOS.RECIBIR_ALQUILERES]: "Recibir alquileres",

    [PERMISOS.CONSULTAR_PEDIDOS]: "Consultar pedidos",
    [PERMISOS.CONSULTAR_ALQUILERES]: "Consultar alquileres",

    [PERMISOS.CONSULTAR_PILOTOS]: "Consultar pilotos",
    [PERMISOS.CONSULTAR_SOLICITUDES_PILOTO]: "Consultar solicitudes de pilotos",
    [PERMISOS.APROBAR_SOLICITUDES_PILOTO]: "Aprobar solicitudes de pilotos",

    [PERMISOS.CONSULTAR_MISIONES]: "Consultar misiones",
    [PERMISOS.EDITAR_MISIONES]: "Editar misiones",
    [PERMISOS.GESTIONAR_ESTADOS_MISION]: "Gestionar estados de misiones",

    [PERMISOS.CONSULTAR_REPORTES]: "Consultar reportes",
    [PERMISOS.EXPORTAR_REPORTES]: "Exportar reportes",
    [PERMISOS.CONSULTAR_HISTORIAL]: "Consultar historial",
    [PERMISOS.EXPORTAR_HISTORIAL]: "Exportar historial",


    [PERMISOS.CONSULTAR_CATEGORIAS]: "Consultar categorías",
    [PERMISOS.CREAR_CATEGORIAS]: "Crear categorías",
    [PERMISOS.EDITAR_CATEGORIAS]: "Editar categorías",
    [PERMISOS.ELIMINAR_CATEGORIAS]: "Eliminar categorías",
    [PERMISOS.CONSULTAR_PRODUCTOS]: "Consultar productos",
    [PERMISOS.CREAR_PRODUCTOS]: "Crear productos",
    [PERMISOS.EDITAR_PRODUCTOS]: "Editar productos",
    [PERMISOS.ELIMINAR_PRODUCTOS]: "Eliminar productos",
    [PERMISOS.EDITAR_PRECIOS]: "Editar precios",
    "inventario.view_almacen": "Consultar almacenes",
    "inventario.add_almacen": "Registrar almacenes",
    "inventario.change_almacen": "Editar almacenes",
    "inventario.view_inventario": "Consultar existencias",
    "inventario.add_inventario": "Registrar existencias",
    "inventario.registrar_entrada": "Registrar entradas de inventario",
    "inventario.ajustar_inventario": "Ajustar inventario",
    "inventario.view_movimientoinventario": "Consultar movimientos de inventario",
    "inventario.view_estadodron": "Consultar drones",
    "inventario.change_estadodron": "Cambiar estado de drones",


    [PERMISOS.CONSULTAR_USUARIOS]:
        "Consultar usuarios",

    [PERMISOS.REGISTRAR_USUARIOS]:
        "Registrar usuarios",

    [PERMISOS.EDITAR_USUARIOS]:
        "Editar usuarios",

    [PERMISOS.GESTIONAR_ESTADOS]:
        "Gestionar estados de usuarios",

    [PERMISOS.CONSULTAR_ROLES]:
        "Consultar roles",

    [PERMISOS.CREAR_ROLES]:
        "Crear roles",

    [PERMISOS.EDITAR_ROLES]:
        "Editar roles",

    [PERMISOS.ELIMINAR_ROLES]:
        "Eliminar roles",

    [PERMISOS.CONSULTAR_PERMISOS]:
        "Consultar permisos",

    [PERMISOS.CONFIGURAR_PERMISOS]:
        "Configurar permisos de roles",

    [PERMISOS.ASIGNAR_ROLES]:
        "Asignar roles a usuarios",

    [PERMISOS.CONSULTAR_REPARACIONES]:
        "Consultar reparaciones",

    [PERMISOS.CREAR_REPARACIONES]:
        "Crear reparaciones",

    [PERMISOS.EDITAR_REPARACIONES]:
        "Editar reparaciones",

    [PERMISOS.ASIGNAR_TECNICOS]:
        "Asignar técnicos",

    [PERMISOS.GESTIONAR_ESTADOS_REPARACION]:
        "Gestionar estados administrativos de reparación",

    [PERMISOS.COTIZAR_REPARACIONES]:
        "Cotizar reparaciones administrativamente"

});

export function obtenerEtiquetaPermiso(permiso) {

    const codigo = typeof permiso === 'string'
        ? permiso
        : permiso?.codigo_completo;

    return ETIQUETAS_PERMISOS[codigo]
        || 'Permiso sin traducci\u00f3n';

}


export const PERMISOS_CONSULTA_INVENTARIO = Object.freeze([
    PERMISOS.CONSULTAR_ALMACENES,
    PERMISOS.CONSULTAR_EXISTENCIAS,
    PERMISOS.CONSULTAR_MOVIMIENTOS,
    PERMISOS.CONSULTAR_DRONES
]);
