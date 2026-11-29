import axiosClient from './axiosClient';

const BASE = '/inventario';

export const listarAlmacenes = async (params = {}, signal) => {
    const { data } = await axiosClient.get(
        `${BASE}/almacenes/`, { params, signal }
    );
    return data;
};

export const consultarAlmacen = async (id) => {
    const { data } = await axiosClient.get(
        `${BASE}/almacenes/${id}/`
    );
    return data;
};

export const listarInventarios = async (params = {}, signal) => {
    const { data } = await axiosClient.get(
        `${BASE}/inventarios/`, { params, signal }
    );
    return data;
};

export const consultarInventario = async (id) => {
    const { data } = await axiosClient.get(
        `${BASE}/inventarios/${id}/`
    );
    return data;
};

export const registrarEntrada = async (id, datos) => {
    const { data } = await axiosClient.post(
        `${BASE}/inventarios/${id}/entrada/`, datos
    );
    return data;
};

export const ajustarInventario = async (id, datos) => {
    const { data } = await axiosClient.post(
        `${BASE}/inventarios/${id}/ajuste/`, datos
    );
    return data;
};

export const listarMovimientos = async (params = {}, signal) => {
    const { data } = await axiosClient.get(
        `${BASE}/movimientos/`, { params, signal }
    );
    return data;
};

export const consultarMovimiento = async (id) => {
    const { data } = await axiosClient.get(
        `${BASE}/movimientos/${id}/`
    );
    return data;
};

export { getDrones, actualizarEstadoDron } from './droneService';

export const crearAlmacen = async (datos) => {
    const { data } = await axiosClient.post(
        `${BASE}/almacenes/`, datos
    );
    return data;
};

export const editarAlmacen = async (id, datos) => {
    const { data } = await axiosClient.patch(
        `${BASE}/almacenes/${id}/`, datos
    );
    return data;
};

export const registrarExistencia = async (datos) => {
    const { data } = await axiosClient.post(
        `${BASE}/inventarios/`, datos
    );
    return data;
};

export const listarVariantesDisponibles = async (signal) => {
    const { data } = await axiosClient.get(
        `${BASE}/inventarios/variantes_disponibles/`,
        { signal }
    );
    return data;
};
