import axiosClient from './axiosClient';

// Precio, días y unidades libres (público, no crea nada)
export const cotizarAlquiler = async ({ variante, fecha_inicio, fecha_fin }) => {
    const { data } = await axiosClient.get('/alquileres/cotizar/', {
        params: { variante, fecha_inicio, fecha_fin },
    });
    return data;
};

// Crea el alquiler PENDIENTE y su pedido: { variante, fecha_inicio, fecha_fin, direccion }
export const crearAlquiler = async (datos) => {
    const { data } = await axiosClient.post('/alquileres/', datos);
    return data;
};

// Historial de alquileres del cliente
export const obtenerAlquileres = async () => {
    const { data } = await axiosClient.get('/alquileres/');
    return data;
};
