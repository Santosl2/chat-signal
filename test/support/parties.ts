import type { KeyPair, KeyPairGenerator, RandomSource, SignatureScheme } from '../../src/crypto/index.ts';
import type { KeyStore, PreKeys } from '../../src/protocol/index.ts';
import { InMemoryKeyStore } from './in-memory-key-store.ts';
import { seededRandom } from './seeded-random.ts';

/** O que uma implementação real precisa fornecer aos testes de contrato. */
export interface Implementation {
  readonly keys: KeyPairGenerator;
  readonly signatures: SignatureScheme;
  readonly preKeys: PreKeys;
}

export interface Party extends Implementation {
  readonly name: string;
  readonly identity: KeyPair;
  readonly keyStore: KeyStore;
}

async function createParty(
  name: string,
  implement: (random: RandomSource) => Implementation,
): Promise<Party> {
  const implementation = implement(seededRandom(name));
  const identity = implementation.keys.generate();
  const keyStore = new InMemoryKeyStore();
  await keyStore.transaction((tx) => tx.saveIdentity(identity));
  return { ...implementation, name, identity, keyStore };
}

/** Dois participantes isolados: nenhum estado ou aleatoriedade em comum. */
export async function createAliceAndBob(
  implement: (random: RandomSource) => Implementation,
): Promise<{ alice: Party; bob: Party }> {
  return {
    alice: await createParty('alice', implement),
    bob: await createParty('bob', implement),
  };
}
