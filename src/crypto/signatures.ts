import type { PrivateKey, PublicKey } from './keys.ts';

declare const brand: unique symbol;

export type Signature = Uint8Array & { readonly [brand]: 'Signature' };

/**
 * Assinaturas XEdDSA: a mesma chave Curve25519 serve para Diffie-Hellman e
 * para assinar. Ed25519 (RFC 8032) não é um substituto compatível.
 *
 * @see https://signal.org/docs/specifications/xeddsa/
 */
export interface SignatureScheme {
  sign(privateKey: PrivateKey, message: Uint8Array): Signature;

  /** Entradas malformadas resultam em `false`, nunca em exceção. */
  verify(publicKey: PublicKey, message: Uint8Array, signature: Signature): boolean;
}
