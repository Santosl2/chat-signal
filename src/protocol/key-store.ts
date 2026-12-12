import type { KeyPair } from '../crypto/index.ts';
import type { OneTimePreKey, PreKeyId, SignedPreKey } from './prekeys.ts';

/** Operações disponíveis dentro de uma transação. */
export interface KeyStoreTransaction {
  saveIdentity(identity: KeyPair): Promise<void>;
  getIdentity(): Promise<KeyPair | undefined>;

  saveSignedPreKey(preKey: SignedPreKey): Promise<void>;
  getSignedPreKey(id: PreKeyId): Promise<SignedPreKey | undefined>;

  saveOneTimePreKey(preKey: OneTimePreKey): Promise<void>;
  /** Lê e remove a prekey; um segundo consumo devolve `undefined`. */
  takeOneTimePreKey(id: PreKeyId): Promise<OneTimePreKey | undefined>;
}

/** Armazenamento local do participante. Contém chaves privadas. */
export interface KeyStore {
  /**
   * Executa `work` de forma isolada. Todas as escritas são confirmadas juntas;
   * se `work` rejeitar, nenhuma é aplicada.
   */
  transaction<T>(work: (tx: KeyStoreTransaction) => Promise<T>): Promise<T>;
}
