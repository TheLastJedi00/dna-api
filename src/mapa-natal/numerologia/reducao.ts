/** Soma dos algarismos de um número (ou de vários). */
export function somaDosAlgarismos(...numeros: number[]): number {
  return numeros
    .join('')
    .split('')
    .reduce((soma, algarismo) => soma + Number(algarismo), 0);
}

/**
 * Reduz somando os algarismos até ficar com um algarismo, parando antes se
 * cair num dos números mestres pedidos (ex.: `[11, 22]`).
 */
export function reduzir(numero: number, mestres: number[] = []): number {
  let n = numero;
  while (n > 9 && !mestres.includes(n)) {
    n = somaDosAlgarismos(n);
  }
  return n;
}

export const MESTRES = [11, 22];
