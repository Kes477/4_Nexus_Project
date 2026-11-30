import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import TecnicoSoporte from './TecnicoSoporte';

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
        onClick={() => onSendMessage('Hola desde soporte técnico')}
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

// Simula componentes UI compartidos para aislar el renderizado de soporte técnico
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
  { id: 201, unread_count: 2, nombre: 'Soporte Técnico' },
];

const requestsMock = [
  { id: 21, status: 'PENDING', sender_email: 'cliente@correo.com' },
  { id: 22, status: 'PENDING', sender_email: 'tecnico@4nexus.hn' },
];

const mensajesMock = [
  { id: 601, content: 'Mensaje de bienvenida', is_editable: true },
];

describe('TecnicoSoporte', () => {
  beforeEach(() => {
    // Limpia mocks y configura sesión y correo del técnico en localStorage
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-tecnico');
    localStorage.setItem('user_email', 'tecnico@4nexus.hn');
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

    render(<TecnicoSoporte />);

    // Verifica que se muestre 1 sala y solo 1 solicitud pendiente externa
    expect(await screen.findByText('Salas: 1')).toBeTruthy();
    expect(screen.getByText('Solicitudes pendientes: 1')).toBeTruthy();
  });

  test('abre una sala, limpia no leídos, envía y edita un mensaje', async () => {
    const listaActualizada = [
      ...mensajesMock,
      { id: 602, content: 'Hola desde soporte técnico', is_editable: true },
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

    render(<TecnicoSoporte />);
    await screen.findByText('Abrir sala 201 (no leídos: 2)');

    // Abre la sala 201 y comprueba contador de no leídos en 0 y mensajes cargados
    fireEvent.click(screen.getByRole('button', { name: /Abrir sala 201/i }));
    expect(await screen.findByText('Sala activa: 201')).toBeTruthy();
    expect(screen.getByText('Abrir sala 201 (no leídos: 0)')).toBeTruthy();
    expect(await screen.findByText('Mensaje de bienvenida')).toBeTruthy();

    // Envía un mensaje y verifica que aparezca en la conversación
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje prueba' }));
    expect(await screen.findByText('Hola desde soporte técnico')).toBeTruthy();

    // Edita el primer mensaje y comprueba el cambio reflejado
    fireEvent.click(screen.getByRole('button', { name: 'Editar primer mensaje' }));
    expect(await screen.findByText('Mensaje editado')).toBeTruthy();
  });

  test('envía una solicitud de nuevo chat y rechaza una solicitud pendiente', async () => {
    mockFetchSoporte(async (url, opts) => {
      if (url.endsWith('/mensajeria/requests/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'created' }) };
      }
      if (url.includes('/mensajeria/requests/21/reject/') && opts?.method === 'POST') {
        return { ok: true, json: async () => ({ status: 'rejected' }) };
      }
      return null;
    });

    render(<TecnicoSoporte />);
    await screen.findByText('Solicitudes pendientes: 1');

    // Abre el modal Nuevo Chat y envía una solicitud a un nuevo correo
    fireEvent.click(screen.getByRole('button', { name: 'Nuevo Chat' }));
    fireEvent.change(screen.getByPlaceholderText('ejemplo@correo.com'), {
      target: { value: 'cliente2@correo.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Solicitud' }));

    const alertas = await screen.findAllByRole('alert');
    expect(
      alertas.some((a) =>
        a.textContent.includes('Solicitud de chat enviada correctamente.')
      )
    ).toBe(true);

    // Rechaza la solicitud pendiente 21 y comprueba la alerta de confirmación
    fireEvent.click(screen.getByRole('button', { name: 'Rechazar 21' }));
    const alertasActualizadas = await screen.findAllByRole('alert');
    expect(
      alertasActualizadas.some((a) =>
        a.textContent.includes('Solicitud rechazada correctamente.')
      )
    ).toBe(true);
  });
});