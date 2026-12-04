import { CENTROS } from '../../human-design/human-design.constants';
import { CORPOS, Corpo, Posicoes } from '../efemerides';
import { portaoELinha } from '../roda';

export type Centro = (typeof CENTROS)[number];

/** Centro de cada portão. */
export const CENTRO_DO_PORTAO: Record<number, Centro> = Object.fromEntries(
  (
    [
      ['Cabeça', [64, 61, 63]],
      ['Ajna', [47, 24, 4, 17, 43, 11]],
      ['Garganta', [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16]],
      ['G', [7, 1, 13, 10, 25, 15, 2, 46]],
      ['Coração', [21, 40, 26, 51]],
      ['Sacral', [34, 5, 14, 29, 59, 9, 3, 42, 27]],
      ['Plexo Solar', [6, 37, 22, 36, 30, 55, 49]],
      ['Baço', [48, 57, 44, 50, 32, 28, 18]],
      ['Raiz', [58, 38, 54, 53, 60, 52, 19, 39, 41]],
    ] as [Centro, number[]][]
  ).flatMap(([centro, portoes]) => portoes.map((p) => [p, centro])),
);

/** Os 36 canais (menor portão primeiro). */
export const PARES_DOS_CANAIS: [number, number][] = [
  [1, 8],
  [2, 14],
  [3, 60],
  [4, 63],
  [5, 15],
  [6, 59],
  [7, 31],
  [9, 52],
  [10, 20],
  [10, 34],
  [10, 57],
  [11, 56],
  [12, 22],
  [13, 33],
  [16, 48],
  [17, 62],
  [18, 58],
  [19, 49],
  [20, 34],
  [20, 57],
  [21, 45],
  [23, 43],
  [24, 61],
  [25, 51],
  [26, 44],
  [27, 50],
  [28, 38],
  [29, 46],
  [30, 41],
  [32, 54],
  [34, 57],
  [35, 36],
  [37, 40],
  [39, 55],
  [42, 53],
  [47, 64],
];

export interface Ativacao {
  portao: number;
  linha: number;
}

export type Ativacoes = Record<Corpo, Ativacao>;

export function ativacoesDe(posicoes: Posicoes): Ativacoes {
  return Object.fromEntries(
    CORPOS.map((corpo) => [corpo, portaoELinha(posicoes[corpo])]),
  ) as Ativacoes;
}

/** Portões ativados pelos 26 corpos (Personalidade e Desenho). */
export function portoesAtivados(...grupos: Ativacoes[]): Set<number> {
  return new Set(grupos.flatMap((g) => Object.values(g).map((a) => a.portao)));
}

/** Canais completos: os dois portões ativados. */
export function canaisDefinidos(portoes: Set<number>): [number, number][] {
  return PARES_DOS_CANAIS.filter(([a, b]) => portoes.has(a) && portoes.has(b));
}

export function centrosDefinidos(canais: [number, number][]): Set<Centro> {
  return new Set(
    canais.flatMap(([a, b]) => [CENTRO_DO_PORTAO[a], CENTRO_DO_PORTAO[b]]),
  );
}

/**
 * Os três grupos gravados no pilar, na ordem da grade (`CENTROS`): definido
 * (tem canal), indefinido (sem canal, mas com portão ativado) e aberto (nenhum
 * portão ativado). Grupo vazio é `""` (spec 011).
 */
export function gruposDeCentros(portoes: Set<number>, definidos: Set<Centro>) {
  const comPortao = new Set([...portoes].map((p) => CENTRO_DO_PORTAO[p]));
  const listar = (filtro: (c: Centro) => boolean) =>
    CENTROS.filter(filtro).join(', ');
  return {
    definidos: listar((c) => definidos.has(c)),
    indefinidos: listar((c) => !definidos.has(c) && comPortao.has(c)),
    abertos: listar((c) => !definidos.has(c) && !comPortao.has(c)),
  };
}
