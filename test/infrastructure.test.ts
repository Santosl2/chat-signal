import { createPrivateKey, createPublicKey, diffieHellman } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { systemRandom, type KeyPair } from '../src/crypto/index.ts';
import { flipBit, InMemoryKeyStore, loadFixture, seededRandom } from './support/index.ts';

// O armazenamento trata chaves como bytes opacos; não há criptografia nestes testes.
const opaqueKeyPair = {
  publicKey: Uint8Array.of(1, 2, 3),
  privateKey: Uint8Array.of(4, 5, 6),
} as unknown as KeyPair;

describe('InMemoryKeyStore', () => {
  async function storeWithOneTimePreKey() {
    const store = new InMemoryKeyStore();
    await store.transaction((tx) => tx.saveOneTimePreKey({ id: 1, keyPair: opaqueKeyPair }));
    return store;
  }

  it('entrega uma One-Time Prekey a apenas um de dois consumos concorrentes', async () => {
    const store = await storeWithOneTimePreKey();
    const take = () => store.transaction((tx) => tx.takeOneTimePreKey(1));
    const results = await Promise.all([take(), take()]);
    expect(results.filter((result) => result !== undefined)).toHaveLength(1);
  });

  it('desfaz todas as escritas quando a transação falha e continua utilizável', async () => {
    const store = await storeWithOneTimePreKey();
    const failing = store.transaction(async (tx) => {
      await tx.takeOneTimePreKey(1);
      await tx.saveIdentity(opaqueKeyPair);
      throw new Error('falha');
    });
    await expect(failing).rejects.toThrow('falha');
    expect(await store.transaction((tx) => tx.getIdentity())).toBeUndefined();
    expect(await store.transaction((tx) => tx.takeOneTimePreKey(1))).toBeDefined();
  });

  it('não compartilha referências mutáveis com quem chama', async () => {
    const store = new InMemoryKeyStore();
    const identity = structuredClone(opaqueKeyPair);
    await store.transaction((tx) => tx.saveIdentity(identity));
    identity.privateKey.fill(0);
    (await store.transaction((tx) => tx.getIdentity()))?.publicKey.fill(0);
    expect(await store.transaction((tx) => tx.getIdentity())).toEqual(opaqueKeyPair);
  });
});

describe('aleatoriedade', () => {
  it('é reproduzível por semente, mas avança a cada chamada', () => {
    const first = seededRandom('a');
    const second = seededRandom('a');
    const block = first.bytes(32);
    expect(block).toEqual(second.bytes(32));
    expect(first.bytes(32)).not.toEqual(block);
    expect(seededRandom('b').bytes(32)).not.toEqual(block);
  });

  it('do sistema respeita o tamanho e não se repete', () => {
    expect(systemRandom.bytes(32)).toHaveLength(32);
    expect(systemRandom.bytes(32)).not.toEqual(systemRandom.bytes(32));
  });

  it('determinística não é importada pelo código de produção', async () => {
    const src = new URL('../src/', import.meta.url);
    const files = (await readdir(src, { recursive: true })).filter((file) => file.endsWith('.ts'));
    expect(files).not.toHaveLength(0);
    for (const file of files) {
      expect(await readFile(new URL(file, src), 'utf8'), file).not.toMatch(/from '[^']*\/test\//);
    }
  });
});

it('flipBit altera exatamente um bit sem modificar a entrada', () => {
  const input = Uint8Array.of(0, 0);
  expect(flipBit(input, 9)).toEqual(Uint8Array.of(0, 2));
  expect(input).toEqual(Uint8Array.of(0, 0));
  expect(() => flipBit(input, 16)).toThrow(RangeError);
});

it('os vetores X25519 da RFC 7748 conferem com o OpenSSL do Node', async () => {
  const { vectors } = await loadFixture('x25519');
  for (const vector of vectors) {
    const bytes = (field: string) => Buffer.from(vector[field] ?? '', 'hex');
    const agree = (privateField: string, publicField: string) =>
      diffieHellman({
        privateKey: createPrivateKey({
          key: Buffer.concat([Buffer.from('302e020100300506032b656e04220420', 'hex'), bytes(privateField)]),
          format: 'der',
          type: 'pkcs8',
        }),
        publicKey: createPublicKey({
          key: Buffer.concat([Buffer.from('302a300506032b656e032100', 'hex'), bytes(publicField)]),
          format: 'der',
          type: 'spki',
        }),
      }).toString('hex');
    expect(agree('alicePrivate', 'bobPublic')).toBe(vector['sharedSecret']);
    expect(agree('bobPrivate', 'alicePublic')).toBe(vector['sharedSecret']);
  }
});
