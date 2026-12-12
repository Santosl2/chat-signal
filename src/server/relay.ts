import type { WebSocket } from 'ws';
import {
  parseClientMessage,
  type ClientMessage,
  type ErrorCode,
  type ServerMessage,
} from '../transport/messages.ts';

/**
 * Encaminha mensagens entre usuários conectados. Não lê nem guarda `payload`.
 * Não há autenticação: quem chegar primeiro fica com o nome.
 */
export class Relay {
  readonly #online = new Map<string, WebSocket>();

  connect(socket: WebSocket): void {
    let user: string | undefined;

    socket.on('message', (data) => {
      const message = parseClientMessage(String(data));
      if (message === undefined) fail(socket, 'invalid-message');
      else if (message.type === 'send') this.#forward(socket, user, message);
      else if (user !== undefined) fail(socket, 'already-joined');
      else if (this.#online.has(message.user)) fail(socket, 'name-taken');
      else {
        user = message.user;
        this.#join(socket, user);
      }
    });

    // O ws fecha a conexão após um erro; sem este ouvinte, o processo cairia.
    socket.on('error', (error) => console.warn('Conexão encerrada:', error.message));

    socket.on('close', () => {
      if (user === undefined) return;
      this.#online.delete(user);
      this.#broadcast({ type: 'presence', user, online: false });
    });
  }

  #join(socket: WebSocket, user: string): void {
    send(socket, { type: 'joined', user, online: [...this.#online.keys()] });
    this.#broadcast({ type: 'presence', user, online: true });
    this.#online.set(user, socket);
  }

  #forward(
    socket: WebSocket,
    from: string | undefined,
    { to, payload }: Extract<ClientMessage, { type: 'send' }>,
  ): void {
    if (from === undefined) return fail(socket, 'not-joined');
    const recipient = this.#online.get(to);
    if (recipient === undefined) return fail(socket, 'recipient-offline');
    send(recipient, { type: 'message', from, payload });
  }

  #broadcast(message: ServerMessage): void {
    for (const socket of this.#online.values()) send(socket, message);
  }
}

function send(socket: WebSocket, message: ServerMessage): void {
  socket.send(JSON.stringify(message));
}

function fail(socket: WebSocket, code: ErrorCode): void {
  send(socket, { type: 'error', code });
}
