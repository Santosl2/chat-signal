# Fixtures

Um arquivo JSON por algoritmo, carregado com `loadFixture('<nome>')`:

```json
{ "source": "https://…", "vectors": [{ "campo": "hexadecimal minúsculo" }] }
```

- `source` deve apontar para a especificação ou implementação oficial de origem.
- Não gere vetores com a própria implementação testada.
- Nunca inclua chaves reais.
