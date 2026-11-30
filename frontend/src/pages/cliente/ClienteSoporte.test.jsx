import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ClienteSoporte from './ClienteSoporte';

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
        onClick={() => onSendMessage('Hola desde soporte cliente')}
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

// Simula componentes UI compartidos para aislar el renderizado de soporte cliente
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
  { id: 301, unread_count: 4, nombre: 'Atención al Cliente' },
];

const requestsMock = [
  { id: 31, status: 'PENDING', sender_email: 'soporte@4nexus.hn' },
  { id: 32, status: 'PENDING', sender_email: 'cliente@4nexus.hn' },
];

const mensajesMock = [
  { id: 701, content: '¿En qué podemos ayudarte?', is_editable: true },
];

describe('ClienteSoporte', () => {
  beforeEach(() => {
    // Limpia mocks y configura sesión y correo del cliente en localStorage
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-cliente');
    localStorage.setItem('user_email', 'cliente@4nexus.hn');
  });

  function mockFetchSoporte(extraHandler) {
    // Responde a requests, rooms y messages según la URL y método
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

    render(<ClienteSoporte />);

    // Verifica que se muestre 1 sala y solo 1 solicitud pendiente externa
    expect(await screen.findByText('Salas: 1')).toBeTruthy();
    expect(screen.getByText('Solicitudes pendientes: 1')).toBeTruthy();
  });

  test('abre una sala, limpia no leídos, envía y edita un mensaje', async () => {
    const listaActualizada = [
      ...mensajesMock,
      { id: 702, content: 'Hola desde soporte cliente', is_editable: true },
    ];
    let mensajesActuales = mensajesMock;

    mockFetchSoporte(async (url, opts) => {
      if (url.includes('/mensajeria/messages/') && opts?.method === 'POST') {
        mensajesActuales = listaActualizada;
        return { ok: true, json: async () => listaActualizada[1] };
      }
      if (url.includes('/mensajeria/messages/') && opts?.method === 'PATCH') {
        return {
          ok: true,
          json: async () => ({ ...mensajesMock[0], content: 'Mensaje editado' }),
        };
      }
      if (url.includes('/mensajeria/messages/')) {
        return { ok: true, json: async () => mensajesActuales };
      }
      return null;
    });

    render(<ClienteSoporte />);
    await screen.findByText('Abrir sala 301 (no leídos: 4)');

    // Abre la sala 301 y comprueba contador de no leídos en 0 y mensajes cargados
    fireEvent.click(screen.getByRole('button', { name: /Abrir sala 301/i }));
    expect(await screen.findByText('Sala activa: 301')).toBeTruthy();
    expect(screen.getByText('Abrir sala 301 (no leídos: 0)')).toBeTruthy();
    expect(await screen.findByText('¿En qué podemos ayudarte?')).toBeTruthy();

    // Envía un mensaje y comprueba que aparezca en la conversación
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje prueba' }));
    expect(await screen.findByText('Hola desde soporte cliente')).toBeTruthy();

    // Edita el primer mensaje y comprueba el cambio reflejado
    fireEvent.click(screen.getByRole('button', { name: 'Editar primer mensaje' }));
    expect(await screen.findByText('Mensaje editado')).toBeTruthy();
  });

  test('envía una solicitud de nuevo chat y acepta una solicitud pendiente', async () => {
    mockFetchSoporte(async (url, opts) => {
      if (url.endsWith('/mensajeria/requests/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'created' }) };
      }
      if (url.includes('/mensajeria/requests/31/accept/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'accepted' }) };
      }
      return null;
    });

    render(<ClienteSoporte />);
    await screen.findByText('Solicitudes pendientes: 1');

    // Abre el modal Nuevo Chat y envía una solicitud a un nuevo correo
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo Chat' }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@correo.com'), {
      target: { value: 'piloto.soporte@4nexus.hn' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Solicitud' }));

    const alertas = await screen.findAllByRole('alert');
    expect(
      alertas.some((a) =>
        a.textContent.includes('Solicitud de chat enviada correctamente.')
      )
    ).toBe(true);

    // Acepta la solicitud pendiente 31 y comprueba la alerta de confirmación
    fireEvent.click(screen.getByRole('button', { name: 'Aceptar 31' }));
    const alertasActualizadas = await screen.findAllByRole('alert');
    expect(
      alertasActualizadas.some((a) =>
        a.textContent.includes('Solicitud aceptada correctamente.')
      )
    ).toBe(true);
  });
});