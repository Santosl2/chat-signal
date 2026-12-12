# Decisões criptográficas

## Decididas

- **Assinaturas XEdDSA.** O PQXDH assina prekeys com a chave de identidade
  Curve25519. Ed25519 comum não é compatível. [XEdDSA], [PQXDH]
- **Chaves públicas codificadas.** `PublicKey` contém `EncodeEC(PK)`, e é esse
  valor que a Signed Prekey assina. O byte 0x05 segue a libsignal. [PQXDH]
- **One-Time Prekeys clássicas não são assinadas.** Uma adulteração não é
  detectável por assinatura. O `id` de uma Signed Prekey também não é coberto. [PQXDH]
- **Aleatoriedade na construção.** A implementação recebe um `RandomSource`;
  as operações não o expõem. A fonte determinística só existe em `test`.
- **Verificação não lança exceção.** Entradas malformadas retornam `false`.
- **Estado transacional.** Consumir uma One-Time Prekey é atômico e desfeito se
  a transação falhar.

## Em aberto

- **Biblioteca de XEdDSA.** A [libsignal] é a oficial (AGPL-3.0), mas sua API para
  Node não aceita aleatoriedade externa em `sign`. A noble-curves não oferece XEdDSA.
- **Vetores de XEdDSA.** A especificação não traz nenhum; a libsignal tem uma
  assinatura fixa nos testes de `curve25519.rs`, útil para verificação.
- **Prekeys pós-quânticas.** O PQXDH exige que sejam assinadas. Entram na etapa do PQXDH.
- **SPQR.** Referência: [implementação oficial em Rust][SPQR] (AGPL-3.0).

## Referências

Além das especificações ligadas acima: [Double Ratchet] e [RFC 7748] (X25519).

[XEdDSA]: https://signal.org/docs/specifications/xeddsa/
[PQXDH]: https://signal.org/docs/specifications/pqxdh/
[Double Ratchet]: https://signal.org/docs/specifications/doubleratchet/
[RFC 7748]: https://www.rfc-editor.org/rfc/rfc7748
[libsignal]: https://github.com/signalapp/libsignal
[SPQR]: https://github.com/signalapp/SparsePostQuantumRatchet
