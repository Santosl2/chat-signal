/** Copia `bytes` com um único bit invertido, preservando o tipo da entrada. */
export function flipBit<T extends Uint8Array>(bytes: T, bitIndex: number): T {
  const copy = Uint8Array.from(bytes);
  const byteIndex = Math.floor(bitIndex / 8);
  const byte = copy[byteIndex];
  if (byte === undefined) throw new RangeError(`bit ${bitIndex} fora do intervalo`);
  copy[byteIndex] = byte ^ (1 << (bitIndex % 8));
  return copy as Uint8Array as T;
}
