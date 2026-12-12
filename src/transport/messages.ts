/** Conteúdo opaco para o servidor. Hoje é texto; depois, o texto cifrado em Base64. */
export type Payload = string;

export type ClientMessage =
  | { readonly type: 'join'; readonly user: string }
  | { readonly type: 'send'; readonly to: string; readonly payload: Payload };

export type ErrorCode =
  | 'invalid-message'
  | 'name-taken'
  | 'already-joined'
  | 'not-joined'
  | 'recipient-offline';

export type ServerMessage =
  | { readonly type: 'joined'; readonly user: string; readonly online: readonly string[] }
  | { readonly type: 'presence'; readonly user: string; readonly online: boolean }
  | { readonly type: 'message'; readonly from: string; readonly payload: Payload }
  | { readonly type: 'error'; readonly code: ErrorCode };

const userName = /^[\p{L}\p{N}_-]{1,32}$/u;

/** Valida dados vindos da rede. Devolve `undefined` se não forem uma mensagem válida. */
export function parseClientMessage(data: string): ClientMessage | undefined {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return undefined;
  }
  if (typeof value !== 'object' || value === null) return undefined;

  const { type, user, to, payload } = value as Record<string, unknown>;
  if (type === 'join' && isUserName(user)) return { type, user };
  if (type === 'send' && isUserName(to) && typeof payload === 'string') return { type, to, payload };
  return undefined;
}

function isUserName(value: unknown): value is string {
  return typeof value === 'string' && userName.test(value);
}
