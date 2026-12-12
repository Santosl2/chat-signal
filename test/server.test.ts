import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import { createChatServer, type ChatServer } from '../src/server/server.ts';
import type { ClientMessage, ServerMessage } from '../src/transport/messages.ts';

let server: ChatServer;
let host: string;

beforeEach(async () => {
  server = createChatServer();
  server.http.listen(0, '127.0.0.1');
  await once(server.http, 'listening');
  host = `127.0.0.1:${(server.http.address() as AddressInfo).port}`;
});

afterEach(() => server.close());

/** Cliente que guarda o que recebe, para que nenhuma mensagem se perca entre esperas. */
async function connect() {
  const socket = new WebSocket(`ws://${host}/ws`);
  const received: ServerMessage[] = [];
  const waiting: ((message: ServerMessage) => void)[] = [];
  socket.on('message', (data) => {
    const message = JSON.parse(String(data)) as ServerMessage;
    const resolve = waiting.shift();
    if (resolve) resolve(message);
    else received.push(message);
  });
  await once(socket, 'open');
  return {
    socket,
    send: (message: ClientMessage) => socket.send(JSON.stringify(message)),
    next: () => {
      const message = received.shift();
      return message ? Promise.resolve(message) : new Promise<ServerMessage>((r) => waiting.push(r));
    },
  };
}

async function join(user: string) {
  const client = await connect();
  client.send({ type: 'join', user });
  return { ...client, joined: await client.next() };
}

describe('relay', () => {
  it('avisa quem entrou, quem já estava e quem saiu', async () => {
    const alice = await join('alice');
    expect(alice.joined).toEqual({ type: 'joined', user: 'alice', online: [] });

    const bob = await join('bob');
    expect(bob.joined).toEqual({ type: 'joined', user: 'bob', online: ['alice'] });
    expect(await alice.next()).toEqual({ type: 'presence', user: 'bob', online: true });

    bob.socket.close();
    expect(await alice.next()).toEqual({ type: 'presence', user: 'bob', online: false });
  });

  it('entrega o payload intacto nos dois sentidos, somente ao destinatário', async () => {
    const alice = await join('alice');
    const bob = await join('bob');
    const carol = await join('carol');
    await alice.next(); // bob entrou
    await alice.next(); // carol entrou
    await bob.next(); // carol entrou

    alice.send({ type: 'send', to: 'bob', payload: 'olá ☕ {"a":1}' });
    expect(await bob.next()).toEqual({ type: 'message', from: 'alice', payload: 'olá ☕ {"a":1}' });
    bob.send({ type: 'send', to: 'alice', payload: 'oi' });
    expect(await alice.next()).toEqual({ type: 'message', from: 'bob', payload: 'oi' });

    // A próxima mensagem de Carol é a resposta a ela mesma, não a conversa alheia.
    carol.send({ type: 'send', to: 'ninguem', payload: 'x' });
    expect(await carol.next()).toEqual({ type: 'error', code: 'recipient-offline' });
  });

  it('não aceita nome em uso, mas o libera quando o dono sai', async () => {
    const alice = await join('alice');
    const other = await join('alice');
    expect(other.joined).toEqual({ type: 'error', code: 'name-taken' });

    const bob = await join('bob');
    alice.socket.close();
    await bob.next(); // alice saiu
    other.send({ type: 'join', user: 'alice' });
    expect(await other.next()).toEqual({ type: 'joined', user: 'alice', online: ['bob'] });
  });

  it('exige entrar antes de enviar, e entrar uma única vez', async () => {
    const client = await connect();
    client.send({ type: 'send', to: 'bob', payload: 'x' });
    expect(await client.next()).toEqual({ type: 'error', code: 'not-joined' });
    client.send({ type: 'join', user: 'alice' });
    await client.next();
    client.send({ type: 'join', user: 'outra' });
    expect(await client.next()).toEqual({ type: 'error', code: 'already-joined' });
  });

  it.each(['{', 'null', '{"type":"join","user":"a b"}', '{"type":"send","to":"bob"}'])(
    'recusa a mensagem inválida %s e mantém a conexão',
    async (data) => {
      const client = await connect();
      client.socket.send(data);
      expect(await client.next()).toEqual({ type: 'error', code: 'invalid-message' });
      client.send({ type: 'join', user: 'alice' });
      expect(await client.next()).toMatchObject({ type: 'joined' });
    },
  );

  it('derruba quem excede o tamanho máximo sem afetar os demais', async () => {
    const alice = await join('alice');
    const bob = await join('bob');
    await alice.next(); // bob entrou
    bob.send({ type: 'send', to: 'alice', payload: 'x'.repeat(100_000) });
    expect(await alice.next()).toEqual({ type: 'presence', user: 'bob', online: false });
  });

  it('recusa conexões abertas por páginas de outra origem', async () => {
    const socket = new WebSocket(`ws://${host}/ws`, { origin: 'https://exemplo.com' });
    const [error] = (await once(socket, 'error')) as [Error];
    expect(error.message).toContain('401');
  });
});

describe('página', () => {
  it('serve o HTML e o script', async () => {
    const page = await fetch(`http://${host}/?user=alice&peer=bob`);
    expect(page.status).toBe(200);
    expect(page.headers.get('content-type')).toContain('text/html');
    const script = await fetch(`http://${host}/app.js`);
    expect(script.headers.get('content-type')).toContain('text/javascript');
  });

  it('não expõe outros arquivos', async () => {
    expect((await fetch(`http://${host}/package.json`)).status).toBe(404);
    expect((await fetch(`http://${host}/..%2f..%2fpackage.json`)).status).toBe(404);
  });
});
