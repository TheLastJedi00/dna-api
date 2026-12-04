import { normalizar } from '../efemerides';
import {
  QUIRON_INICIO,
  QUIRON_LONGITUDES,
  QUIRON_PASSO_DIAS,
} from './quiron.dados';

const DIA_MS = 86_400_000;

/**
 * Longitude eclíptica tropical de Quíron no instante, em graus (0 a 360).
 * Interpola (cúbica, 4 pontos) a tabela do JPL Horizons de 5 em 5 dias; o erro
 * fica abaixo de 1″ de arco. Fora de 1900–2060 → `null` (sem Quíron).
 */
export function longitudeDeQuiron(instante: Date): number | null {
  const t = (instante.getTime() - QUIRON_INICIO) / DIA_MS / QUIRON_PASSO_DIAS;
  const i = Math.floor(t) - 1;
  if (i < 0 || i + 3 >= QUIRON_LONGITUDES.length) return null;
  // Desenrola a volta de 360° entre os 4 pontos antes de interpolar.
  const y = [0, 1, 2, 3].map((k) => QUIRON_LONGITUDES[i + k] / 1e4);
  for (let k = 1; k < 4; k++) {
    y[k] = y[k - 1] + ((((y[k] - y[k - 1] + 180) % 360) + 360) % 360) - 180;
  }
  const x = t - i; // entre 1 e 2
  let soma = 0;
  for (let k = 0; k < 4; k++) {
    let peso = 1;
    for (let j = 0; j < 4; j++) if (j !== k) peso *= (x - j) / (k - j);
    soma += peso * y[k];
  }
  return normalizar(soma);
}
