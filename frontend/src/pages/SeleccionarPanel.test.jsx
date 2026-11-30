import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SeleccionarPanel from './SeleccionarPanel';
import { useSesion } from '../hooks/useSesion';
import { obtenerPaneles } from '../config/paneles';

const mockNavigate = vi.fn();

// Simula useNavigate para verificar selección de panel y cierre de sesión
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}));

// Simula el hook de sesión para controlar usuario y cerrarSesion
vi.mock('../hooks/useSesion', () => ({
  useSesion: vi.fn(),
}));

// Simula obtenerPaneles para probar distintos roles o listas vacías
vi.mock('../config/paneles', () => ({
  obtenerPaneles: vi.fn(),
}));

// Simula Navbar y Footer para aislar SeleccionarPanel
vi.mock('../components/layout/Navbar', () => ({
  default: () => <nav data-testid="navbar">Navbar</nav>,
}));

vi.mock('../components/layout/Footer', () => ({
  default: () => <footer data-testid="footer">Footer</footer>,
}));

describe('SeleccionarPanel', () => {
  let cerrarSesionMock;

  beforeEach(() => {
    // Limpia mocks y prepara usuario y función cerrarSesion antes de cada prueba
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    cerrarSesionMock = vi.fn();

    useSesion.mockReturnValue({
      usuario: { first_name: 'Carlos', rol: 'admin' },
      cerrarSesion: cerrarSesionMock,
    });
  });

  test('muestra el saludo del usuario, renderiza los paneles y navega al seleccionar uno', () => {
    obtenerPaneles.mockReturnValue([
      { id: 'admin', nombre: 'Administración', ruta: '/admin' },
      { id: 'piloto', nombre: 'Operaciones de Piloto', ruta: '/piloto' },
    ]);

    render(<SeleccionarPanel />);

    // Verifica bienvenida y botones de paneles disponibles
    expect(screen.getByText(/Bienvenido, Carlos\./i)).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Administración/i })
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Operaciones de Piloto/i })
    ).toBeTruthy();

    // Selecciona el panel de piloto y verifica la navegación
    fireEvent.click(
      screen.getByRole('button', { name: /Operaciones de Piloto/i })
    );
    expect(mockNavigate).toHaveBeenCalledWith('/piloto');
  });

  test('muestra mensaje cuando no hay paneles disponibles y cierra sesión hacia /login', () => {
    obtenerPaneles.mockReturnValue([]);

    render(<SeleccionarPanel />);

    // Comprueba aviso cuando el usuario no tiene paneles asignados
    expect(
      screen.getByText(/No tienes paneles disponibles\./i)
    ).toBeTruthy();

    // Cierra sesión y redirige a /login con replace: true
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    expect(cerrarSesionMock).toHaveBeenCalledTimes(1);
    expect(mockNavigate).toHaveBeenCalledWith('/login', { replace: true });
  });
});