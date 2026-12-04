import { partesDaData } from './data';
import { NUMEROS_FAVORAVEIS_BASE } from './favoraveis.constants';

/**
 * Lista a partir do 1º e do 2º número (decisão 8): 3º = 2º × 2; depois soma,
 * alternando, o 1º e o 2º, até passar do dia 31. Em ordem e sem repetição.
 */
export function listaFavoravel(primeiro: number, segundo: number): number[] {
  const lista = new Set([primeiro, segundo]);
  const passos = [primeiro, segundo];
  let atual = segundo * 2;
  for (let i = 0; atual <= 31; i++) {
    lista.add(atual);
    atual += passos[i % 2];
  }
  return [...lista].sort((a, b) => a - b);
}

/** Números (dias) favoráveis pela data de nascimento; `[]` se a data não existe. */
export function numerosFavoraveis(data: string): number[] {
  const { dia, mes } = partesDaData(data);
  const par = NUMEROS_FAVORAVEIS_BASE[mes - 1]?.[dia - 1];
  return par ? listaFavoravel(...par) : [];
}
