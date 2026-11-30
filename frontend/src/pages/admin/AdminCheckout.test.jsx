import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AdminCheckout from './AdminCheckout';

// Mock del componente Button compartido para aislar el renderizado y capturar onClick
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, ...rest }) => (
    <button type="button" onClick={onClick} {...rest}>
      {children}
    </button>
  ),
}));

describe('AdminCheckout', () => {
  let onConfirm;
  let onBack;

  beforeEach(() => {
    // Limpia mocks y crea espías frescos para los callbacks de props
    vi.restoreAllMocks();
    onConfirm = vi.fn();
    onBack = vi.fn();
  });

  // Renderiza el componente con sus props mínimas reutilizables
  const renderCheckout = () =>
    render(<AdminCheckout onConfirm={onConfirm} onBack={onBack} />);

  test('renderiza el encabezado y subtítulo del resumen de vuelo', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Verifica el título principal y el subtítulo (cotización preliminar)
    expect(screen.getByText('Resumen de Vuelo')).toBeTruthy();
    expect(screen.getByText('Cotización preliminar')).toBeTruthy();
  });

  test('muestra los datos del servicio, área y piloto asignado', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Verifica las etiquetas de cada fila del resumen
    expect(screen.getByText('Servicio')).toBeTruthy();
    expect(screen.getByText('Área')).toBeTruthy();
    expect(screen.getByText('Piloto')).toBeTruthy();

    // Verifica los valores correspondientes a cada etiqueta
    expect(screen.getByText('Fumigación / Riego')).toBeTruthy();
    expect(screen.getByText('12 Hectáreas')).toBeTruthy();
    expect(screen.getByText('Javier Reyes')).toBeTruthy();
  });

  test('muestra el total estimado de la cotización con formato de moneda', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Verifica la etiqueta del total y el monto con formato L
    expect(screen.getByText('Total Estimado')).toBeTruthy();
    expect(screen.getByText('L 2,300.00')).toBeTruthy();
  });

  test('muestra el código de referencia de la misión', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Verifica el código de la barra/leyenda inferior del ticket
    expect(screen.getByText('MIS-FUM-001')).toBeTruthy();
  });

  test('llama a onBack al hacer clic en "Volver al Panel"', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Dispara el clic en el botón de volver
    fireEvent.click(screen.getByRole('button', { name: /Volver al Panel/i }));

    // Asegura que el callback onBack se ejecutó exactamente una vez
    expect(onBack).toHaveBeenCalledTimes(1);
    // Asegura que el callback onConfirm NO se ejecutó
    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('llama a onConfirm al hacer clic en "Confirmar y Programar"', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Dispara el clic en el botón de confirmación
    fireEvent.click(screen.getByRole('button', { name: /Confirmar y Programar/i }));

    // Asegura que el callback onConfirm se ejecutó exactamente una vez
    expect(onConfirm).toHaveBeenCalledTimes(1);
    // Asegura que el callback onBack NO se ejecutó
    expect(onBack).not.toHaveBeenCalled();
  });

  test('renderiza ambos botones de acción (volver y confirmar)', () => {
    // Monta el componente con los handlers mock
    renderCheckout();

    // Verifica la existencia de los dos botones accionables por rol
    expect(screen.getByRole('button', { name: /Volver al Panel/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Confirmar y Programar/i })).toBeTruthy();
  });
});