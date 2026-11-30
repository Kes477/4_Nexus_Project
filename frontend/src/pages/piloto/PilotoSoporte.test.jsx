import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import PilotoSoporte from './PilotoSoporte';

// Simula ChatSidebar para probar selección de sala, solicitudes y apertura del modal
vi.mock('../../components/chat/ChatSidebar', () => ({
  default: ({
    rooms,
    pendingRequests,
    onNewChat,
    setActiveRoomId,
    onRequestAction,
  }) => (
    <div data-testid="chat-sidebar">
      <span>Salas: {rooms.length}</span>
      <span>Solicitudes pendientes: {pendingRequests.length}</span>
      <button type="button" onClick={onNewChat}>
        Nuevo Chat
      </button>
      {rooms.map((room) => (
        <button
          key={room.id}
          type="button"
          onClick={() => setActiveRoomId(room.id)}
        >
          Abrir sala {room.id} (no leídos: {room.unread_count ?? 0})
        </button>
      ))}
      {pendingRequests.map((req) => (
        <div key={req.id}>
          <button
            type="button"
            onClick={() => onRequestAction(req.id, 'accept')}
          >
            Aceptar {req.id}
          </button>
          <button
            type="button"
            onClick={() => onRequestAction(req.id, 'reject')}
          >
            Rechazar {req.id}
          </button>
        </div>
      ))}
    </div>
  ),
}));

// Simula ChatWindow para probar envío y edición de mensajes en la sala activa
vi.mock('../../components/chat/ChatWindow', () => ({
  default: ({ activeRoom, messages, onSendMessage, onEditMessage }) => (
    <div data-testid="chat-window">
      <span>Sala activa: {activeRoom ? activeRoom.id : 'ninguna'}</span>
      <ul>
        {messages.map((m) => (
          <li key={m.id}>{m.content}</li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onSendMessage('Hola desde la bitácora')}
      >
        Enviar mensaje prueba
      </button>
      {messages[0] && (
        <button
          type="button"
          onClick={() => onEditMessage(messages[0].id, 'Mensaje editado')}
        >
          Editar primer mensaje
        </button>
      )}
    </div>
  ),
}));

// Simula componentes UI compartidos para aislar el renderizado de soporte
vi.mock('../../components/ui', () => ({
  Loader: ({ text }) => <div>{text}</div>,
  Alert: ({ title, message, onClose }) => (
    <div role="alert">
      {title && <strong>{title}</strong>}
      {title ? `: ${message}` : message}
      {onClose && (
        <button type="button" onClick={onClose}>
          Cerrar alerta
        </button>
      )}
    </div>
  ),
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
  Input: ({ value, onChange, placeholder, type = 'text', required }) => (
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
    />
  ),
  Modal: ({ isOpen, title, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
      </div>
    ) : null,
}));

// Datos simulados de salas, solicitudes pendientes y mensajes
const roomsMock = [
  { id: 101, unread_count: 3, nombre: 'Soporte Técnico' },
];

const requestsMock = [
  { id: 11, status: 'PENDING', sender_email: 'cliente@correo.com' },
  { id: 12, status: 'PENDING', sender_email: 'piloto@4nexus.hn' },
];

const mensajesMock = [
  { id: 501, content: 'Mensaje inicial', is_editable: true },
];

describe('PilotoSoporte', () => {
  beforeEach(() => {
    // Limpia mocks y configura sesión y usuario en localStorage
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-piloto');
    localStorage.setItem('user_email', 'piloto@4nexus.hn');
  });

  function mockFetchSoporte(extraHandler) {
    // Responde a requests, rooms y messages según la URL consultada
    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts) => {
      if (extraHandler) {
        const custom = await extraHandler(url, opts);
        if (custom) return custom;
      }
      if (url.includes('/mensajeria/requests/')) {
        return { ok: true, json: async () => requestsMock };
      }
      if (url.includes('/mensajeria/rooms/')) {
        return { ok: true, json: async () => roomsMock };
      }
      if (url.includes('/mensajeria/messages/')) {
        return { ok: true, json: async () => mensajesMock };
      }
      return { ok: false, json: async () => ({}) };
    });
  }

  test('carga salas y filtra solo solicitudes pendientes de otros usuarios', async () => {
    mockFetchSoporte();

    render(<PilotoSoporte />);

    // Verifica que se cargue 1 sala y solo 1 solicitud pendiente externa
    expect(await screen.findByText('Salas: 1')).toBeTruthy();
    expect(screen.getByText('Solicitudes pendientes: 1')).toBeTruthy();
  });

  test('abre una sala, limpia no leídos, envía y edita un mensaje', async () => {
    const listaActualizada = [
      ...mensajesMock,
      { id: 502, content: 'Hola desde la bitácora', is_editable: true },
    ];
    let mensajesActuales = mensajesMock;

    mockFetchSoporte(async (url, opts) => {
      if (url.includes('/mensajeria/messages/') && opts?.method === 'POST') {
        mensajesActuales = listaActualizada;
        return { ok: true, json: async () => listaActualizada[1] };
      }
      if (url.includes('/mensajeria/messages/') && opts?.method === 'PATCH') {
        return { ok: true, json: async () => ({ ...mensajesMock[0], content: 'Mensaje editado' }) };
      }
      if (url.includes('/mensajeria/messages/')) {
        return { ok: true, json: async () => mensajesActuales };
      }
      return null;
    });

    render(<PilotoSoporte />);
    await screen.findByText('Abrir sala 101 (no leídos: 3)');

    // Selecciona la sala 101 y verifica que no leídos pase a 0 y carguen mensajes
    fireEvent.click(screen.getByRole('button', { name: /Abrir sala 101/i }));
    expect(await screen.findByText('Sala activa: 101')).toBeTruthy();
    expect(screen.getByText('Abrir sala 101 (no leídos: 0)')).toBeTruthy();
    expect(await screen.findByText('Mensaje inicial')).toBeTruthy();

    // Envía un nuevo mensaje y comprueba que aparezca en la ventana de chat
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje prueba' }));
    expect(await screen.findByText('Hola desde la bitácora')).toBeTruthy();

    // Edita el primer mensaje y comprueba el texto actualizado
    fireEvent.click(screen.getByRole('button', { name: 'Editar primer mensaje' }));
    expect(await screen.findByText('Mensaje editado')).toBeTruthy();
  });

  test('envía una solicitud de nuevo chat y acepta una solicitud pendiente', async () => {
    mockFetchSoporte(async (url, opts) => {
      if (url.endsWith('/mensajeria/requests/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'created' }) };
      }
      if (url.includes('/mensajeria/requests/11/accept/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'accepted' }) };
      }
      return null;
    });

    render(<PilotoSoporte />);
    await screen.findByText('Solicitudes pendientes: 1');

    // Abre el modal Nuevo Chat, ingresa correo y envía la solicitud
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo Chat' }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@correo.com'), {
      target: { value: 'nuevo@correo.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Solicitud' }));

    const alertas = await screen.findAllByRole('alert');
    expect(
      alertas.some((a) =>
        a.textContent.includes('Solicitud de chat enviada correctamente.')
      )
    ).toBe(true);

    // Acepta la solicitud pendiente 11 y comprueba la confirmación
    fireEvent.click(screen.getByRole('button', { name: 'Aceptar 11' }));
    const alertasActualizadas = await screen.findAllByRole('alert');
    expect(
      alertasActualizadas.some((a) =>
        a.textContent.includes('Solicitud aceptada correctamente.')
      )
    ).toBe(true);
  });
});