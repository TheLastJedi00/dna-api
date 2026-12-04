import { SIGNOS } from '../astrology/astrology.constants';
import { normalizar } from './efemerides';

/** Portões na ordem da roda, a partir de 2° de Aquário (302°). */
const RODA = [
  41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23,
  8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33, 7, 4, 29, 59, 40, 64,
  47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58,
  38, 54, 61, 60,
];
const INICIO = 302;
const PORTAO = 360 / 64;
const LINHA = PORTAO / 6;

/** Portão (1–64) e linha (1–6) de uma longitude eclíptica. */
export function portaoELinha(longitude: number): {
  portao: number;
  linha: number;
} {
  const posicao = normalizar(longitude - INICIO);
  const indice = Math.floor(posicao / PORTAO);
  const linha = Math.floor((posicao - indice * PORTAO) / LINHA) + 1;
  return { portao: RODA[indice], linha };
}

/** Signo tropical de uma longitude, no nome gravado pela spec 011. */
export function signoDe(longitude: number): (typeof SIGNOS)[number] {
  return SIGNOS[Math.floor(normalizar(longitude) / 30)];
}

/** Casa (1–12) de uma longitude, pelas cúspides na ordem das casas. */
export function casaDe(longitude: number, cuspides: number[]): number {
  for (let i = 0; i < 12; i++) {
    const inicio = cuspides[i];
    const tamanho = normalizar(cuspides[(i + 1) % 12] - inicio);
    if (normalizar(longitude - inicio) < tamanho) {
      return i + 1;
    }
  }
  return 12;
}
