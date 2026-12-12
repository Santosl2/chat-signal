# Signal Chat Laboratory

Laboratório educacional de mensageria 1:1 baseado no Signal Protocol moderno.
Nesta etapa existem apenas a fundação, as interfaces e os testes de contrato;
nenhum protocolo ou biblioteca criptográfica foi escolhido ou implementado.

## Uso

```sh
nvm use
pnpm install
pnpm check   # typecheck + testes
```

## Estrutura

| Pasta | Responsabilidade | Pode importar |
|---|---|---|
| `src/crypto` | Interfaces criptográficas e CSPRNG do sistema | nada do projeto |
| `src/protocol` | Prekeys e persistência transacional (interfaces) | `src/crypto` |
| `test` | Testes, Alice/Bob, fonte determinística e fixtures | tudo |

## Próximo passo

1. Escolha a biblioteca de XEdDSA ([docs/crypto-decisions.md](docs/crypto-decisions.md)).
2. Implemente `KeyPairGenerator` e `SignatureScheme` em `src/crypto`, e `PreKeys` em `src/protocol`.
3. Ligue tudo em [test/implementation.ts](test/implementation.ts).

Até lá, os testes de contrato aparecem como **skipped**, não como aprovados.
Antes de PQXDH, Double Ratchet ou SPQR, adicione os vetores correspondentes em
[test/fixtures](test/fixtures/README.md).
