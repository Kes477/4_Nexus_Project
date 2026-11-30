import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AdminConfigCarga from './AdminConfigCarga';

// Mock de Button e Input compartidos para aislar el renderizado y capturar eventos
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, ...rest }) => (
    <button type="button" onClick={onClick} {...rest}>
      {children}
    </button>
  ),
  Input: ({ placeholder, type, ...rest }) => (
    <input placeholder={placeholder} type={type || 'text'} {...rest} />
  ),
}));

describe('AdminConfigCarga', () => {
  let onNext;
  let onBack;

  beforeEach(() => {
    // Limpia mocks y crea espías frescos para los callbacks de props
    vi.restoreAllMocks();
    onNext = vi.fn();
    onBack = vi.fn();
  });

  // Renderiza el componente con sus props mínimas reutilizables
  const renderConfig = () =>
    render(<AdminConfigCarga onNext={onNext} onBack={onBack} />);

  test('renderiza el título principal de configuración de carga', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica el encabezado principal de la pantalla
    expect(screen.getByText('Configuración: Transporte de Carga')).toBeTruthy();
  });

  test('renderiza los títulos de ambas secciones (origen/destino y carga)', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica los dos subtítulos de panel numerados
    expect(screen.getByText(/1\. Puntos de Origen y Destino/i)).toBeTruthy();
    expect(screen.getByText(/2\. Especificación de Carga/i)).toBeTruthy();
  });

  test('muestra el placeholder del mapa interactivo', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica el texto del recuadro que simula el mapa de rutas
    expect(screen.getByText('[ Mapa Interactivo - Seleccionar Ruta ]')).toBeTruthy();
  });

  test('renderiza los labels de puntos A y B con sus inputs', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica las etiquetas de origen y destino
    expect(screen.getByText('Punto A (Recolección)')).toBeTruthy();
    expect(screen.getByText('Punto B (Descarga)')).toBeTruthy();

    // Verifica los inputs con placeholder de coordenadas (hay dos iguales)
    const inputsUbicacion = screen.getAllByPlaceholderText('Coordenadas o ubicación...');
    expect(inputsUbicacion.length).toBe(2);
  });

  test('renderiza los labels e inputs de especificación de carga', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica las etiquetas de peso y cantidad
    expect(screen.getByText('Peso Estimado (KG)')).toBeTruthy();
    expect(screen.getByText('Cantidad de Cajas / Bultos')).toBeTruthy();

    // Verifica los inputs numéricos con sus placeholders
    const inputPeso = screen.getByPlaceholderText('Ej: 30');
    const inputCantidad = screen.getByPlaceholderText('Ej: 5');
    expect(inputPeso).toBeTruthy();
    expect(inputCantidad).toBeTruthy();

    // Asegura que ambos inputs numéricos usan type="number"
    expect(inputPeso.getAttribute('type')).toBe('number');
    expect(inputCantidad.getAttribute('type')).toBe('number');
  });

  test('renderiza ambos botones de acción (volver y revisar cotización)', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Verifica la existencia de los dos botones accionables por rol
    expect(screen.getByRole('button', { name: /Volver al Panel/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Revisar Cotización/i })).toBeTruthy();
  });

  test('llama a onBack al hacer clic en "Volver al Panel"', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Dispara el clic en el botón de volver
    fireEvent.click(screen.getByRole('button', { name: /Volver al Panel/i }));

    // Asegura que onBack se ejecutó una vez y onNext no
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onNext).not.toHaveBeenCalled();
  });

  test('llama a onNext al hacer clic en "Revisar Cotización"', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Dispara el clic en el botón de avanzar al siguiente paso
    fireEvent.click(screen.getByRole('button', { name: /Revisar Cotización/i }));

    // Asegura que onNext se ejecutó una vez y onBack no
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
  });

  test('permite escribir en los inputs sin romper el renderizado', () => {
    // Monta el componente con los handlers mock
    renderConfig();

    // Obtiene el input de peso y simula la escritura del usuario
    const inputPeso = screen.getByPlaceholderText('Ej: 30');
    fireEvent.change(inputPeso, { target: { value: '45' } });

    // Verifica que el valor se refleja en el input (comportamiento no controlado)
    expect(inputPeso.value).toBe('45');
  });
});