declare const brand: unique symbol;

/**
 * Chave pública já codificada como `EncodeEC(PK)`: um byte identificando a
 * curva (0x05 para Curve25519) seguido da coordenada u de 32 bytes.
 *
 * @see https://signal.org/docs/specifications/pqxdh/
 */
export type PublicKey = Uint8Array & { readonly [brand]: 'PublicKey' };

/** Chave privada. Nunca deve sair do dispositivo do participante. */
export type PrivateKey = Uint8Array & { readonly [brand]: 'PrivateKey' };

export interface KeyPair {
  readonly publicKey: PublicKey;
  readonly privateKey: PrivateKey;
}

export interface KeyPairGenerator {
  generate(): KeyPair;
}
