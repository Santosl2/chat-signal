import { readFile } from 'node:fs/promises';

/** Vetores de referência; todos os valores são bytes em hexadecimal. */
export interface Fixture {
  readonly source: string;
  readonly vectors: readonly Readonly<Record<string, string>>[];
}

export async function loadFixture(name: string): Promise<Fixture> {
  const url = new URL(`../fixtures/${name}.json`, import.meta.url);
  const content: unknown = JSON.parse(await readFile(url, 'utf8'));
  if (!isFixture(content)) throw new TypeError(`Fixture inválida: ${name}`);
  return content;
}

function isFixture(value: unknown): value is Fixture {
  return (
    isRecord(value) &&
    typeof value['source'] === 'string' &&
    value['source'].startsWith('https://') &&
    Array.isArray(value['vectors']) &&
    value['vectors'].length > 0 &&
    value['vectors'].every((vector) => isRecord(vector) && Object.values(vector).every(isHex))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isHex(value: unknown): boolean {
  return typeof value === 'string' && /^(?:[0-9a-f]{2})+$/.test(value);
}
