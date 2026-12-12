import type { KeyPair } from '../../src/crypto/index.ts';
import type {
  KeyStore,
  KeyStoreTransaction,
  OneTimePreKey,
  PreKeyId,
  SignedPreKey,
} from '../../src/protocol/index.ts';

interface State {
  identity: KeyPair | undefined;
  readonly signedPreKeys: Map<PreKeyId, SignedPreKey>;
  readonly oneTimePreKeys: Map<PreKeyId, OneTimePreKey>;
}

/** Transações em série sobre uma cópia do estado, trocada apenas no sucesso. */
export class InMemoryKeyStore implements KeyStore {
  #state: State = { identity: undefined, signedPreKeys: new Map(), oneTimePreKeys: new Map() };
  #queue: Promise<unknown> = Promise.resolve();

  transaction<T>(work: (tx: KeyStoreTransaction) => Promise<T>): Promise<T> {
    const result = this.#queue.then(async () => {
      const draft = structuredClone(this.#state);
      const value = await work(openTransaction(draft));
      // A cópia impede que uma transação retida altere o estado confirmado.
      this.#state = structuredClone(draft);
      return value;
    });
    this.#queue = result.catch(() => undefined);
    return result;
  }
}

function openTransaction(state: State): KeyStoreTransaction {
  return {
    async saveIdentity(identity) {
      state.identity = structuredClone(identity);
    },
    async getIdentity() {
      return structuredClone(state.identity);
    },
    async saveSignedPreKey(preKey) {
      state.signedPreKeys.set(preKey.id, structuredClone(preKey));
    },
    async getSignedPreKey(id) {
      return structuredClone(state.signedPreKeys.get(id));
    },
    async saveOneTimePreKey(preKey) {
      state.oneTimePreKeys.set(preKey.id, structuredClone(preKey));
    },
    async takeOneTimePreKey(id) {
      const preKey = state.oneTimePreKeys.get(id);
      state.oneTimePreKeys.delete(id);
      return preKey;
    },
  };
}
