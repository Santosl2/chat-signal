# Signal Chat Laboratory

Laboratório educacional de mensageria 1:1 baseado no Signal Protocol moderno.
Existem a fundação, os testes de contrato e um relay WebSocket com uma página de
teste. **As mensagens ainda trafegam sem criptografia**: nenhum protocolo ou biblioteca criptográfica foi escolhido ou implementado.

## Uso

```sh
nvm use
pnpm install
pnpm dev     # servidor em http://localhost:3000
pnpm check   # typecheck + testes
```

Com o servidor no ar, abra as duas URLs impressas no terminal, uma por aba, e
clique em Conectar em cada uma.

## Estrutura

| Pasta | Responsabilidade | Pode importar |
|---|---|---|
| `src/crypto` | Interfaces criptográficas e CSPRNG do sistema | nada do projeto |
| `src/protocol` | Prekeys e persistência transacional (interfaces) | `src/crypto` |
| `src/transport` | Mensagens trocadas entre cliente e servidor | nada do projeto |
| `src/server` | HTTP e relay WebSocket; não conhece chaves nem lê o conteúdo | `src/transport` |
| `src/web` | Página de teste no navegador | nada do projeto |
| `test` | Testes, Alice/Bob, fonte determinística e fixtures | tudo |

## Próximo passo

1. Escolha a biblioteca de XEdDSA ([docs/crypto-decisions.md](docs/crypto-decisions.md)).
2. Implemente `KeyPairGenerator` e `SignatureScheme` em `src/crypto`, e `PreKeys` em `src/protocol`.
3. Ligue tudo em [test/implementation.ts](test/implementation.ts).

Até lá, os testes de contrato aparecem como **skipped**, não como aprovados.
Antes de PQXDH, Double Ratchet ou SPQR, adicione os vetores correspondentes em
[test/fixtures](test/fixtures/README.md).
