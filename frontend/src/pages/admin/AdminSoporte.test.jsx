import { describe, test, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminSoporte from './AdminSoporte';

// Simula componentes UI compartidos para aislar la bandeja y el modal de nuevo chat
vi.mock('../../components/ui', () => ({
  Input: ({ type = 'text', placeholder, value, onChange, required }) => (
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      required={required}
    />
  ),
  Modal: ({ isOpen, title, onClose, children }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <h2>{title}</h2>
        <button type="button" onClick={onClose}>
          Cerrar modal
        </button>
        {children}
      </div>
    ) : null,
  Alert: ({ type, title, message, onClose }) => (
    <div role="alert" data-type={type}>
      {title && <strong>{title}: </strong>}
      <span>{message}</span>
      {onClose && (
        <button type="button" onClick={onClose}>
          Cerrar alerta
        </button>
      )}
    </div>
  ),
  Loader: ({ text }) => <div role="status">{text}</div>,
  Button: ({ children, onClick, disabled, type = 'button' }) => (
    <button type={type} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

// Simula ChatSidebar para probar selección de sala, solicitudes y apertura del modal
vi.mock('../../components/chat/ChatSidebar', () => ({
  default: ({
    rooms,
    pendingRequests,
    activeRoomId,
    setActiveRoomId,
    onNewChat,
    onRequestAction,
  }) => (
    <aside data-testid="chat-sidebar">
      <span>Salas: {rooms.length}</span>
      <span>Solicitudes pendientes: {pendingRequests.length}</span>
      <span>Sala activa: {activeRoomId ?? 'ninguna'}</span>
      <button type="button" onClick={onNewChat}>
        Nuevo Chat
      </button>
      {rooms.map((room) => (
        <button
          key={room.id}
          type="button"
          onClick={() => setActiveRoomId(room.id)}
        >
          Abrir {room.name || `Sala ${room.id}`}
        </button>
      ))}
      {pendingRequests.map((req) => (
        <div key={req.id}>
          <span>Solicitud de {req.sender_email}</span>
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
    </aside>
  ),
}));

// Simula ChatWindow para probar envío y edición de mensajes
vi.mock('../../components/chat/ChatWindow', () => ({
  default: ({ activeRoom, messages, onSendMessage, onEditMessage }) => (
    <section data-testid="chat-window">
      <span>
        Ventana: {activeRoom ? activeRoom.name || `Sala ${activeRoom.id}` : 'Sin sala'}
      </span>
      <span>Mensajes: {messages.length}</span>
      {messages.map((m) => (
        <div key={m.id}>
          <span>{m.content}</span>
          <button
            type="button"
            onClick={() => onEditMessage(m.id, `${m.content} (editado)`)}
          >
            Editar {m.id}
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onSendMessage('Hola desde soporte')}
      >
        Enviar mensaje
      </button>
    </section>
  ),
}));

const roomsMock = [
  { id: 10, name: 'Soporte Cliente 1', unread_count: 2 },
  { id: 11, name: 'Soporte Piloto 2', unread_count: 0 },
];

const requestsMock = [
  { id: 1, sender_email: 'cliente@4nexus.hn', status: 'PENDING' },
  { id: 2, sender_email: 'admin@4nexus.hn', status: 'PENDING' },
];

const messagesSala10Mock = [
  { id: 501, content: 'Necesito ayuda con mi misión', is_editable: true },
];

describe('AdminSoporte', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    localStorage.setItem('access_token', 'token-admin');
    localStorage.setItem('user_email', 'admin@4nexus.hn');
  });

  function mockFetchSoporte({
    rooms = roomsMock,
    requests = requestsMock,
    messages = messagesSala10Mock,
    postRequestResponse = { ok: true, json: async () => ({ status: 'created' }) },
    actionResponse = { ok: true, json: async () => ({}) },
  } = {}) {
    let mensajesActuales = [...messages];

    return vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, opts = {}) => {
      const urlStr = String(url);
      const method = opts.method || 'GET';

      if (urlStr.includes('/mensajeria/requests/') && method === 'GET') {
        return { ok: true, json: async () => requests };
      }
      if (urlStr.includes('/mensajeria/rooms/') && method === 'GET') {
        return { ok: true, json: async () => rooms };
      }
      if (
        urlStr.includes('/mensajeria/requests/') &&
        method === 'POST' &&
        /\/\d+\/(accept|reject)\//.test(urlStr)
      ) {
        return actionResponse;
      }
      if (urlStr.includes('/mensajeria/requests/') && method === 'POST') {
        return postRequestResponse;
      }
      if (urlStr.includes('/mensajeria/messages/') && method === 'GET') {
        return { ok: true, json: async () => mensajesActuales };
      }
      if (urlStr.includes('/mensajeria/messages/') && method === 'POST') {
        const body = JSON.parse(opts.body || '{}');
        mensajesActuales = [
          ...mensajesActuales,
          { id: Date.now(), content: body.content, is_editable: true },
        ];
        return { ok: true, json: async () => ({}) };
      }
      if (/\/mensajeria\/messages\/\d+\//.test(urlStr) && method === 'PATCH') {
        const id = Number(urlStr.match(/\/mensajeria\/messages\/(\d+)\//)[1]);
        const body = JSON.parse(opts.body || '{}');
        mensajesActuales = mensajesActuales.map((m) =>
          m.id === id ? { ...m, content: body.content } : m
        );
        return { ok: true, json: async () => ({}) };
      }

      return { ok: false, json: async () => ({}) };
    });
  }

  test('muestra loader inicial antes de cargar los datos', () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise(() => {}));
    render(<AdminSoporte />);
    expect(screen.getByText('Cargando mensajería...')).toBeTruthy();
  });

  test('carga salas y solicitudes pendientes excluyendo las propias', async () => {
    mockFetchSoporte();
    render(<AdminSoporte />);

    // Solo cliente@4nexus.hn cuenta como pendiente recibida (admin@4nexus.hn se excluye)
    expect(await screen.findByText('Salas: 2')).toBeTruthy();
    expect(screen.getByText('Solicitudes pendientes: 1')).toBeTruthy();
    expect(screen.getByText('Solicitud de cliente@4nexus.hn')).toBeTruthy();
    expect(screen.queryByText('Solicitud de admin@4nexus.hn')).toBeNull();
  });

  test('selecciona una sala, carga mensajes y permite enviar y editar mensajes', async () => {
    mockFetchSoporte();

    render(<AdminSoporte />);
    await screen.findByText('Abrir Soporte Cliente 1');

    fireEvent.click(screen.getByRole('button', { name: 'Abrir Soporte Cliente 1' }));

    expect(await screen.findByText('Sala activa: 10')).toBeTruthy();
    expect(await screen.findByText('Necesito ayuda con mi misión')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }));
    expect(await screen.findByText('Hola desde soporte')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Editar 501' }));
    expect(
      await screen.findByText('Necesito ayuda con mi misión (editado)')
    ).toBeTruthy();
  });

  test('envía una nueva solicitud de chat desde el modal y muestra mensaje de éxito', async () => {
    const fetchSpy = mockFetchSoporte();

    render(<AdminSoporte />);
    await screen.findByText('Nuevo Chat');

    fireEvent.click(screen.getByRole('button', { name: 'Nuevo Chat' }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText('ejemplo@correo.com'), {
      target: { value: 'piloto@4nexus.hn' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Enviar Solicitud' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/mensajeria/requests/'),
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ receiver_email: 'piloto@4nexus.hn' }),
        })
      );
    });
    expect(
      await screen.findByText('Solicitud de chat enviada correctamente.')
    ).toBeTruthy();
  });

  test('acepta una solicitud pendiente y actualiza el estado', async () => {
    const fetchSpy = mockFetchSoporte();

    render(<AdminSoporte />);
    await screen.findByText('Aceptar 1');

    fireEvent.click(screen.getByRole('button', { name: 'Aceptar 1' }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/mensajeria/requests/1/accept/'),
        expect.objectContaining({ method: 'POST' })
      );
    });
    expect(
      await screen.findByText('Solicitud aceptada correctamente.')
    ).toBeTruthy();
  });
});