import type { KeyPair, PublicKey, Signature } from '../crypto/index.ts';

export type PreKeyId = number;

export interface SignedPreKey {
  readonly id: PreKeyId;
  readonly keyPair: KeyPair;
  readonly signature: Signature;
}

/** Parte publicável de uma Signed Prekey. */
export interface SignedPreKeyPublic {
  readonly id: PreKeyId;
  readonly publicKey: PublicKey;
  readonly signature: Signature;
}

/**
 * One-Time Prekey clássica. O PQXDH não a assina, portanto sua adulteração não
 * é detectável por assinatura.
 */
export interface OneTimePreKey {
  readonly id: PreKeyId;
  readonly keyPair: KeyPair;
}

/** @see https://signal.org/docs/specifications/pqxdh/ */
export interface PreKeys {
  /** Assina a chave pública codificada. O `id` não é coberto pela assinatura. */
  createSigned(identity: KeyPair, id: PreKeyId): SignedPreKey;

  verifySigned(identityKey: PublicKey, preKey: SignedPreKeyPublic): boolean;

  /** Cria `count` prekeys com ids consecutivos a partir de `firstId`. */
  createOneTime(firstId: PreKeyId, count: number): readonly OneTimePreKey[];
}
