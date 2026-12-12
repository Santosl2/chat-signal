import { randomBytes } from 'node:crypto';

/**
 * Origem de bytes aleatórios. Implementações a recebem na construção, para que
 * os testes injetem uma fonte determinística sem alterar as operações.
 */
export interface RandomSource {
  bytes(length: number): Uint8Array;
}

/** CSPRNG do sistema operacional: a única fonte permitida em produção. */
export const systemRandom: RandomSource = {
  bytes: (length) => new Uint8Array(randomBytes(length)),
};
