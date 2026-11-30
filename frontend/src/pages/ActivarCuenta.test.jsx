import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ActivarCuenta from './ActivarCuenta';

function renderConHash(hash = '#uid=user-42&token=tok-abc') {
  // Configura el hash de la URL antes de montar ActivarCuenta
  window.location.hash = hash;
  return render(
    <MemoryRouter>
      <ActivarCuenta />
    </MemoryRouter>
  );
}

describe('ActivarCuenta', () => {
  beforeEach(() => {
    // Limpia mocks y restablece el hash antes de cada prueba
    vi.restoreAllMocks();
    window.location.hash = '';
  });

  test('muestra enlace no disponible cuando faltan uid o token en el hash', () => {
    renderConHash('#uid=solo-usuario');

    // Verifica que se muestre el aviso de enlace no válido
    expect(screen.getByText('Enlace no disponible')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Activar cuenta' })).toBeNull();
  });

  test('valida longitud mínima y coincidencia de contraseñas antes de enviar', () => {
    renderConHash();

    const inputNueva = screen.getByLabelText(/Nueva contraseña/i);
    const inputConfirmar = screen.getByLabelText(/Confirmar contraseña/i);
    const botonSubmit = screen.getByRole('button', { name: 'Activar cuenta' });

    // Prueba contraseña corta (menos de 8 caracteres)
    fireEvent.change(inputNueva, { target: { value: '12345' } });
    fireEvent.change(inputConfirmar, { target: { value: '12345' } });
    fireEvent.click(botonSubmit);

    expect(screen.getByRole('alert').textContent).toContain(
      'La contraseña debe tener al menos 8 caracteres.'
    );

    // Prueba contraseñas que no coinciden
    fireEvent.change(inputNueva, { target: { value: 'ClaveSegura1!' } });
    fireEvent.change(inputConfirmar, { target: { value: 'OtraClave1!' } });
    fireEvent.click(botonSubmit);

    expect(screen.getByRole('alert').textContent).toContain(
      'Las contraseñas no coinciden.'
    );
  });

  test('envía la activación y muestra confirmación con enlace a iniciar sesión', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => ({ detail: 'Cuenta activada' }),
    });

    renderConHash('#uid=user-42&token=tok-abc');

    const inputNueva = screen.getByLabelText(/Nueva contraseña/i);
    const inputConfirmar = screen.getByLabelText(/Confirmar contraseña/i);

    fireEvent.change(inputNueva, { target: { value: 'ClaveSegura1!' } });
    fireEvent.change(inputConfirmar, { target: { value: 'ClaveSegura1!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/auth/activar/'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            uid: 'user-42',
            token: 'tok-abc',
            password: 'ClaveSegura1!',
            confirmar_password: 'ClaveSegura1!',
          }),
        })
      );
    });

    // Comprueba vista de éxito y enlace hacia /login
    expect(
      await screen.findByText('Cuenta activada correctamente')
    ).toBeTruthy();
    const enlaceLogin = screen.getByRole('link', { name: /Iniciar sesión/i });
    expect(enlaceLogin.getAttribute('href')).toBe('/login');
  });

  test('muestra alerta de error si el servidor rechaza la activación', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 400,
      headers: { get: () => 'application/json' },
      json: async () => ({ detail: 'El enlace de activación ha expirado.' }),
    });

    renderConHash();

    fireEvent.change(screen.getByLabelText(/Nueva contraseña/i), {
      target: { value: 'ClaveSegura1!' },
    });
    fireEvent.change(screen.getByLabelText(/Confirmar contraseña/i), {
      target: { value: 'ClaveSegura1!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Activar cuenta' }));

    const alerta = await screen.findByRole('alert');
    expect(alerta.textContent).toContain('El enlace de activación ha expirado.');
  });
});