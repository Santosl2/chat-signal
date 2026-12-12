import { createHash } from 'node:crypto';
import type { RandomSource } from '../../src/crypto/index.ts';

/** Fonte reproduzível, exclusiva para testes: SHAKE256(contador || semente). */
export function seededRandom(seed: string): RandomSource {
  let counter = 0;
  return {
    bytes(length) {
      const block = createHash('shake256', { outputLength: length })
        .update(`${counter++}:${seed}`)
        .digest();
      return new Uint8Array(block);
    },
  };
}
