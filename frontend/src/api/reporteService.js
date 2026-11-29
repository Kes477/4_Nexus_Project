import axiosClient from './axiosClient';

// Qué reportes existen
export const obtenerReportes = async () => {
    const { data } = await axiosClient.get('/reportes/');
    return data;
};

// Datos del reporte para mostrarlos en pantalla
export const obtenerReporte = async (clave, { desde, hasta } = {}) => {
    const { data } = await axiosClient.get(`/reportes/${clave}/`, { params: { desde, hasta } });
    return data;
};

// Descarga el reporte como archivo: formato = 'pdf' o 'csv'
export const descargarReporte = async (clave, formato, { desde, hasta } = {}) => {
    const respuesta = await axiosClient.get(`/reportes/${clave}/`, {
        params: { desde, hasta, formato },
        responseType: 'blob',
    });

    const rango = desde && hasta ? `-${desde.replaceAll('-', '')}-${hasta.replaceAll('-', '')}` : '';
    const url = URL.createObjectURL(respuesta.data);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `reporte-${clave}${rango}.${formato}`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
};
