import fc from 'fast-check';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SignedPreKey, SignedPreKeyPublic } from '../src/protocol/index.ts';
import { createAliceAndBob, flipBit, type Party } from './support/index.ts';
import { implement } from './implementation.ts';

const message = new TextEncoder().encode('mensagem de teste');

function publicPart({ id, keyPair, signature }: SignedPreKey): SignedPreKeyPublic {
  return { id, publicKey: keyPair.publicKey, signature };
}

const bitOf = (bytes: Uint8Array) => fc.nat({ max: bytes.length * 8 - 1 });

describe.skipIf(implement === undefined)('contratos', () => {
  let alice: Party;
  let bob: Party;

  beforeEach(async () => {
    if (implement === undefined) throw new Error('Nenhuma implementação ligada');
    ({ alice, bob } = await createAliceAndBob(implement));
  });

  describe('1. identidades', () => {
    it('são independentes entre Alice e Bob', () => {
      expect(alice.identity.publicKey).not.toEqual(bob.identity.publicKey);
      expect(alice.identity.privateKey).not.toEqual(bob.identity.privateKey);
    });

    it('usam a codificação EncodeEC de Curve25519', () => {
      expect(alice.identity.publicKey).toHaveLength(33);
      expect(alice.identity.publicKey[0]).toBe(0x05);
    });

    it('nunca se repetem no mesmo participante', () => {
      expect(alice.keys.generate()).not.toEqual(alice.keys.generate());
    });

    it('são reproduzíveis com a fonte determinística de teste', async () => {
      if (implement === undefined) throw new Error('Nenhuma implementação ligada');
      const again = await createAliceAndBob(implement);
      expect(again.alice.identity).toEqual(alice.identity);
    });
  });

  describe('2. assinaturas', () => {
    it('validam com a identidade de quem assinou, para qualquer mensagem', () => {
      fc.assert(
        fc.property(fc.uint8Array(), (anyMessage) => {
          const signature = alice.signatures.sign(alice.identity.privateKey, anyMessage);
          expect(bob.signatures.verify(alice.identity.publicKey, anyMessage, signature)).toBe(true);
        }),
      );
    });

    it('não validam com outra identidade', () => {
      const signature = alice.signatures.sign(alice.identity.privateKey, message);
      expect(bob.signatures.verify(bob.identity.publicKey, message, signature)).toBe(false);
    });
  });

  describe('3. Signed Prekeys', () => {
    it('são assinadas pela identidade do dono', () => {
      const preKey = bob.preKeys.createSigned(bob.identity, 7);
      const { publicKey, signature } = publicPart(preKey);
      expect(preKey.id).toBe(7);
      expect(publicKey).not.toEqual(bob.identity.publicKey);
      expect(alice.signatures.verify(bob.identity.publicKey, publicKey, signature)).toBe(true);
      expect(alice.preKeys.verifySigned(bob.identity.publicKey, publicPart(preKey))).toBe(true);
    });

    it('são rejeitadas quando atribuídas a outra identidade', () => {
      const preKey = publicPart(bob.preKeys.createSigned(bob.identity, 1));
      expect(alice.preKeys.verifySigned(alice.identity.publicKey, preKey)).toBe(false);
    });
  });

  describe('4. One-Time Prekeys', () => {
    it('têm ids consecutivos e chaves distintas', () => {
      const preKeys = bob.preKeys.createOneTime(10, 20);
      expect(preKeys.map(({ id }) => id)).toEqual(Array.from({ length: 20 }, (_, i) => 10 + i));
      const publicKeys = preKeys.map(({ keyPair }) => Buffer.from(keyPair.publicKey).toString('hex'));
      expect(new Set(publicKeys).size).toBe(20);
    });

    it('são consumidas uma única vez', async () => {
      const [preKey] = bob.preKeys.createOneTime(1, 1);
      if (preKey === undefined) throw new Error('Nenhuma prekey gerada');
      await bob.keyStore.transaction((tx) => tx.saveOneTimePreKey(preKey));
      const take = () => bob.keyStore.transaction((tx) => tx.takeOneTimePreKey(1));
      expect(await take()).toEqual(preKey);
      expect(await take()).toBeUndefined();
    });
  });

  it('5. integridade: a Signed Prekey continua válida após ser persistida', async () => {
    const original = bob.preKeys.createSigned(bob.identity, 1);
    await bob.keyStore.transaction((tx) => tx.saveSignedPreKey(original));
    const stored = await bob.keyStore.transaction((tx) => tx.getSignedPreKey(1));
    if (stored === undefined) throw new Error('Signed Prekey não encontrada');
    expect(stored).toEqual(original);
    expect(alice.preKeys.verifySigned(bob.identity.publicKey, publicPart(stored))).toBe(true);
  });

  describe('6. adulteração de um único bit', () => {
    it('da mensagem é rejeitada', () => {
      const signature = alice.signatures.sign(alice.identity.privateKey, message);
      fc.assert(
        fc.property(bitOf(message), (bit) => {
          const tampered = flipBit(message, bit);
          expect(bob.signatures.verify(alice.identity.publicKey, tampered, signature)).toBe(false);
        }),
      );
    });

    it('da assinatura é rejeitada', () => {
      const signature = alice.signatures.sign(alice.identity.privateKey, message);
      fc.assert(
        fc.property(bitOf(signature), (bit) => {
          const tampered = flipBit(signature, bit);
          expect(bob.signatures.verify(alice.identity.publicKey, message, tampered)).toBe(false);
        }),
      );
    });

    it('da chave ou da assinatura de uma Signed Prekey é rejeitada', () => {
      const preKey = publicPart(bob.preKeys.createSigned(bob.identity, 1));
      fc.assert(
        fc.property(bitOf(preKey.publicKey), bitOf(preKey.signature), (keyBit, signatureBit) => {
          const badKey = { ...preKey, publicKey: flipBit(preKey.publicKey, keyBit) };
          const badSignature = { ...preKey, signature: flipBit(preKey.signature, signatureBit) };
          expect(alice.preKeys.verifySigned(bob.identity.publicKey, badKey)).toBe(false);
          expect(alice.preKeys.verifySigned(bob.identity.publicKey, badSignature)).toBe(false);
        }),
      );
    });

    it('assinaturas truncadas retornam false, sem exceção', () => {
      const signature = alice.signatures.sign(alice.identity.privateKey, message);
      const truncated = signature.slice(0, -1) as typeof signature;
      expect(bob.signatures.verify(alice.identity.publicKey, message, truncated)).toBe(false);
    });
  });
});
