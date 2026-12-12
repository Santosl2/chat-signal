import type { RandomSource } from '../src/crypto/index.ts';
import type { Implementation } from './support/index.ts';

/**
 * Ponto único de ligação com a implementação real. Enquanto for `undefined`, os
 * testes de contrato aparecem como pendentes (skipped). Não ligue um dublê aqui.
 */
export const implement: ((random: RandomSource) => Implementation) | undefined = undefined;
