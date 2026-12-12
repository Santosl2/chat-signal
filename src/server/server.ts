import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import { WebSocketServer } from 'ws';
import { Relay } from './relay.ts';

export interface ChatServer {
  readonly http: Server;
  close(): Promise<void>;
}

/** Somente estes arquivos são servidos. */
const pages = new Map([
  ['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
  ['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }],
]);

export function createChatServer(): ChatServer {
  const http = createServer(async (request, response) => {
    const page = pages.get((request.url ?? '/').split('?', 1)[0] ?? '/');
    if (page === undefined) {
      response.writeHead(404).end();
      return;
    }
    try {
      const body = await readFile(new URL(`../web/${page.file}`, import.meta.url));
      response.writeHead(200, { 'content-type': page.type, 'cache-control': 'no-store' }).end(body);
    } catch (error) {
      console.error(error);
      response.writeHead(500).end();
    }
  });

  const relay = new Relay();
  const sockets = new WebSocketServer({
    server: http,
    path: '/ws',
    maxPayload: 64 * 1024,
    verifyClient: ({ req }: { req: IncomingMessage }) => isSameOrigin(req),
  });
  sockets.on('connection', (socket) => relay.connect(socket));

  return {
    http,
    async close() {
      for (const socket of sockets.clients) socket.terminate();
      sockets.close();
      http.closeAllConnections();
      await new Promise((resolve) => http.close(resolve));
    },
  };
}

/** Navegadores sempre enviam `Origin`; clientes fora do navegador podem omiti-lo. */
function isSameOrigin({ headers }: IncomingMessage): boolean {
  return headers.origin === undefined || headers.origin === `http://${headers.host}`;
}
