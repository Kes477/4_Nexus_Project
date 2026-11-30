// AdminPerfil.test.jsx
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import AdminPerfil from './AdminPerfil';

// ─── Mock hoisted del hook useSesion (evita problemas de hoisting con vi.mock) ───
const { mockActualizarUsuario } = vi.hoisted(() => ({
  mockActualizarUsuario: vi.fn(), // Espía para actualizarUsuario
}));
vi.mock('../../hooks/useSesion', () => ({
  useSesion: () => ({ actualizarUsuario: mockActualizarUsuario }), // Hook simulado
}));

// ─── Mock de MisDirecciones: expone un botón para disparar onPrincipalChange ───
vi.mock('../../components/cliente/MisDirecciones', () => ({
  default: ({ onPrincipalChange }) => (
    <div data-testid="mis-direcciones">
      <button type="button" onClick={() => onPrincipalChange?.({ ubicacion_texto: 'Tegucigalpa, HN' })}>
        Set dirección
      </button>
    </div>
  ),
}));

// ─── Mock de componentes UI para aislar el renderizado ───
vi.mock('../../components/ui', () => ({
  Button: ({ children, onClick, disabled, type = 'button', variant, size, ...rest }) => (
    <button type={type} onClick={onClick} disabled={disabled} {...rest}>{children}</button>
  ),
  Badge: ({ text }) => <span data-testid="badge">{text}</span>,
  // Modal: solo renderiza si isOpen; expone aria-label para getByRole
  Modal: ({ isOpen, title, children }) => isOpen ? (
    <div role="dialog" aria-label={title}>
      <h2>{title}</h2>
      {children}
    </div>
  ) : null,
  // Input: forwarding name, type, required, disabled, data-error para aserciones
  Input: ({ value, onChange, onBlur, name, type = 'text', error, disabled, required, placeholder, ...rest }) => (
    <input
      type={type}
      name={name}
      value={value ?? ''}
      onChange={onChange}
      onBlur={onBlur}
      disabled={disabled}
      required={required}
      placeholder={placeholder}
      data-error={error || undefined}
      {...rest}
    />
  ),
  SectionHeading: ({ title }) => <h2>{title}</h2>,
  Alert: ({ type, title, message, onClose }) => (
    <div role="alert" data-type={type}>
      <strong>{title}</strong>
      <span>{message}</span>
      {onClose && <button type="button" onClick={onClose}>X</button>}
    </div>
  ),
}));

// Perfil base devuelto por el GET
const mockPerfil = {
  first_name: 'Juan',
  last_name: 'Pérez',
  email: 'juan@example.com',
  telefono: '1234-5678',
  foto_perfil_url: 'https://example.com/avatar.jpg',
  date_joined: '2024-01-15T10:00:00Z',
  is_active: true,
};

// Fábrica de mock de fetch con respuestas configurables
const setupFetch = (opciones = {}) => {
  const { perfil = mockPerfil, patchOk = true, postOk = true } = opciones;
  const calls = []; // Registro de todas las llamadas

  global.fetch = vi.fn((url, opts = {}) => {
    const urlStr = String(url);
    const method = opts.method || 'GET';
    calls.push({ url: urlStr, method, body: opts.body });

    // GET perfil
    if (urlStr.includes('/auth/perfil/') && method === 'GET') {
      return Promise.resolve({ ok: true, json: () => Promise.resolve(perfil) });
    }
    // POST cambio de contraseña
    if (urlStr.includes('/auth/perfil/cambiar-password/')) {
      return Promise.resolve({
        ok: postOk,
        json: () => Promise.resolve(postOk ? {} : { password_actual: ['Incorrecta'] }),
      });
    }
    // PATCH perfil (detecta si es FormData → subida de foto)
    if (urlStr.includes('/auth/perfil/') && method === 'PATCH') {
      const esFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData;
      const body = esFormData
        ? { foto_perfil_url: 'https://example.com/new.jpg' } // Respuesta de subida
        : (patchOk ? perfil : { first_name: ['Error'] }); // Respuesta de datos
      return Promise.resolve({ ok: patchOk, json: () => Promise.resolve(body) });
    }
    return Promise.resolve({ ok: true, json: () => Promise.resolve({}) }); // Fallback
  });

  return { calls };
};

// Renderiza el componente y espera a que el perfil cargue
const renderPerfil = async (onLogout = vi.fn()) => {
  const utils = render(<AdminPerfil onLogout={onLogout} />);
  await waitFor(() => expect(screen.getByText(/Juan Pérez/)).toBeTruthy(), { timeout: 2000 });
  return utils;
};

describe('AdminPerfil', () => {
  beforeEach(() => {
    vi.restoreAllMocks(); // Limpia spies entre tests
    mockActualizarUsuario.mockReset(); // Resetea el mock del hook
    localStorage.clear(); // Limpia almacenamiento
    localStorage.setItem('access_token', 'fake-token'); // Token ficticio
    // Mock del portapapeles
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockResolvedValue() },
      configurable: true,
    });
    // Mock de URL.createObjectURL (necesario al subir fotos)
    global.URL.createObjectURL = vi.fn(() => 'blob:preview');
    global.URL.revokeObjectURL = vi.fn();
  });

  // ─── Carga inicial y fetch ────────────────────────────────────
  test('carga y renderiza los datos del perfil', async () => {
    setupFetch();
    await renderPerfil();
    expect(screen.getByText(/Juan Pérez/)).toBeTruthy(); // Nombre completo
    expect(screen.getByText('juan@example.com')).toBeTruthy(); // Email
    expect(screen.getByText('1234-5678')).toBeTruthy(); // Teléfono
    expect(screen.getByTestId('badge').textContent).toBe('Administrador'); // Badge
  });

  test('hace GET a /auth/perfil/ al montar', async () => {
    const { calls } = setupFetch();
    await renderPerfil();
    const getCall = calls.find(c => c.method === 'GET' && c.url.includes('/auth/perfil/'));
    expect(getCall).toBeTruthy(); // Verifica la petición inicial
  });

  test('muestra alerta si no hay token en localStorage', async () => {
    localStorage.removeItem('access_token'); // Sin token
    setupFetch();
    render(<AdminPerfil onLogout={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    expect(screen.getByText(/No se pudieron cargar los datos del perfil/)).toBeTruthy();
  });

  test('renderiza la foto de perfil cuando existe', async () => {
    setupFetch();
    await renderPerfil();
    const img = screen.getByAltText('Foto de perfil');
    expect(img.getAttribute('src')).toBe('https://example.com/avatar.jpg'); // URL correcta
  });

  // ─── Copiar al portapapeles ───────────────────────────────────
  test('copia el teléfono al hacer clic en su botón', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByTitle(/Copiar teléfono/i));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith('1234-5678'));
  });

  test('copia el email al hacer clic en su botón', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByTitle(/Copiar correo/i));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith('juan@example.com'));
  });

  // ─── Modal: editar datos personales ───────────────────────────
  test('abre el modal de edición con los datos precargados', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/ }));
    expect(screen.getByRole('dialog', { name: 'Editar Datos Personales' })).toBeTruthy();
    expect(screen.getByDisplayValue('Juan')).toBeTruthy(); // Nombre precargado
    expect(screen.getByDisplayValue('Pérez')).toBeTruthy(); // Apellido precargado
    expect(screen.getByDisplayValue('1234-5678')).toBeTruthy(); // Teléfono precargado
    expect(screen.getByDisplayValue('juan@example.com').disabled).toBe(true); // Email deshabilitado
  });

  test('guarda datos con PATCH y muestra mensaje de éxito', async () => {
    const { calls } = setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/ }));
    const dialog = screen.getByRole('dialog', { name: 'Editar Datos Personales' });
    fireEvent.change(dialog.querySelector('[name="firstName"]'), { target: { value: 'Carlos' } }); // Cambia nombre
    fireEvent.click(within(dialog).getByRole('button', { name: /Guardar Cambios/ })); // Envía
    await waitFor(() => {
      const patch = calls.find(c => c.method === 'PATCH' && !(c.body instanceof FormData));
      expect(patch).toBeTruthy();
      expect(JSON.parse(patch.body).first_name).toBe('Carlos'); // Payload correcto
    });
    await waitFor(() => expect(screen.getByText(/Datos personales actualizados correctamente/)).toBeTruthy());
    expect(mockActualizarUsuario).toHaveBeenCalled(); // Hook invocado
  });

  test('muestra error si el PATCH de datos falla', async () => {
    setupFetch({ patchOk: false }); // Fuerza error
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/ }));
    const dialog = screen.getByRole('dialog', { name: 'Editar Datos Personales' });
    fireEvent.click(within(dialog).getByRole('button', { name: /Guardar Cambios/ }));
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
  });

  test('bloquea el envío si el nombre tiene caracteres inválidos', async () => {
    const { calls } = setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Editar Perfil/ }));
    const dialog = screen.getByRole('dialog', { name: 'Editar Datos Personales' });
    const firstNameInput = dialog.querySelector('[name="firstName"]');
    fireEvent.change(firstNameInput, { target: { value: '123' } }); // Nombre inválido (regex)
    fireEvent.blur(firstNameInput); // Marca touched + valida
    const patchesBefore = calls.filter(c => c.method === 'PATCH').length;
    fireEvent.click(within(dialog).getByRole('button', { name: /Guardar Cambios/ }));
    await new Promise(r => setTimeout(r, 50)); // Espera breve
    const patchesAfter = calls.filter(c => c.method === 'PATCH').length;
    expect(patchesAfter).toBe(patchesBefore); // No se envió nada
  });

  // ─── Modal: cambio de contraseña ──────────────────────────────
  test('abre el modal de cambio de contraseña', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/ }));
    expect(screen.getByRole('dialog', { name: 'Cambiar Contraseña' })).toBeTruthy();
  });

  test('el botón está deshabilitado si la contraseña no es válida', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/ }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    expect(within(dialog).getByRole('button', { name: /Cambiar Contraseña/ }).disabled).toBe(true);
  });

  test('habilita el submit cuando los campos son válidos y coinciden', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/ }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputs = dialog.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'actual123' } }); // Contraseña actual
    fireEvent.change(inputs[1], { target: { value: 'Passw0rd!' } }); // Nueva (cumple todo)
    fireEvent.change(inputs[2], { target: { value: 'Passw0rd!' } }); // Confirmación
    await waitFor(() => {
      expect(within(dialog).getByRole('button', { name: /Cambiar Contraseña/ }).disabled).toBe(false);
    });
  });

  test('envía POST a cambiar-password con los valores correctos', async () => {
    const { calls } = setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/ }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputs = dialog.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'actual123' } });
    fireEvent.change(inputs[1], { target: { value: 'Passw0rd!' } });
    fireEvent.change(inputs[2], { target: { value: 'Passw0rd!' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Cambiar Contraseña/ }));
    await waitFor(() => {
      const post = calls.find(c => c.method === 'POST' && c.url.includes('cambiar-password'));
      expect(post).toBeTruthy();
      const body = JSON.parse(post.body);
      expect(body.password_actual).toBe('actual123');
      expect(body.password_nueva).toBe('Passw0rd!');
    });
  });

  test('muestra error si el cambio de contraseña falla', async () => {
    setupFetch({ postOk: false }); // Fuerza error
    await renderPerfil();
    fireEvent.click(screen.getByRole('button', { name: /Cambiar Contraseña/ }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar Contraseña' });
    const inputs = dialog.querySelectorAll('input[type="password"]');
    fireEvent.change(inputs[0], { target: { value: 'actual123' } });
    fireEvent.change(inputs[1], { target: { value: 'Passw0rd!' } });
    fireEvent.change(inputs[2], { target: { value: 'Passw0rd!' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Cambiar Contraseña/ }));
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0));
  });

  // ─── Subida de foto ───────────────────────────────────────────
  test('sube una nueva foto y actualiza el avatar', async () => {
    const { calls } = setupFetch();
    const { container } = await renderPerfil();
    const fileInput = container.querySelector('input[type="file"]');
    const file = new File(['fake'], 'photo.jpg', { type: 'image/jpeg' }); // Archivo válido
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => {
      const patch = calls.find(c => c.method === 'PATCH' && c.body instanceof FormData);
      expect(patch).toBeTruthy(); // Se envió FormData
    });
    await waitFor(() => expect(mockActualizarUsuario).toHaveBeenCalled()); // Hook invocado
    expect(global.URL.createObjectURL).toHaveBeenCalledWith(file); // Preview creado
  });

  test('ignora archivos que no son imágenes', async () => {
    const { calls } = setupFetch();
    const { container } = await renderPerfil();
    const fileInput = container.querySelector('input[type="file"]');
    const file = new File(['text'], 'doc.txt', { type: 'text/plain' }); // Archivo inválido
    fireEvent.change(fileInput, { target: { files: [file] } });
    await new Promise(r => setTimeout(r, 50));
    const patch = calls.find(c => c.method === 'PATCH' && c.body instanceof FormData);
    expect(patch).toBeFalsy(); // No se envió nada
  });

  // ─── Patrones de fondo (cabecera) ─────────────────────────────
  test('el modal de patrón no se muestra inicialmente', async () => {
    setupFetch();
    await renderPerfil();
    expect(screen.queryByText('1. Mosaico Geométrico')).toBeNull();
  });

  test('abre el modal de selección de patrón', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByTitle('Cambiar Fondo de Cabecera'));
    // Hay 2 modales de patrón (duplicado en el componente), ambos deben aparecer
    await waitFor(() => expect(screen.getAllByText('1. Mosaico Geométrico').length).toBeGreaterThan(0));
  });

  test('cambia el patrón y lo persiste en localStorage', async () => {
    setupFetch();
    await renderPerfil();
    fireEvent.click(screen.getByTitle('Cambiar Fondo de Cabecera'));
    const opciones = screen.getAllByText('5. Círculos Concéntricos');
    fireEvent.click(opciones[0]); // Clickea el primero (los 2 modales tienen el handler)
    expect(localStorage.getItem('nexus_header_pattern')).toBe('patron-5'); // Persistido
  });

  // ─── Logout y direcciones ─────────────────────────────────────
  test('llama a onLogout al pulsar Cerrar Sesión', async () => {
    setupFetch();
    const onLogout = vi.fn();
    await renderPerfil(onLogout);
    fireEvent.click(screen.getByRole('button', { name: /Cerrar Sesión/ }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  test('renderiza MisDirecciones y muestra la dirección principal', async () => {
    setupFetch();
    await renderPerfil();
    expect(screen.getByTestId('mis-direcciones')).toBeTruthy(); // Hijo montado
    fireEvent.click(screen.getByRole('button', { name: 'Set dirección' })); // Dispara onPrincipalChange
    await waitFor(() => expect(screen.getByText(/Tegucigalpa, HN/)).toBeTruthy());
  });
});