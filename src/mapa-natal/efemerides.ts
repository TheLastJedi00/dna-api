/**
 * Contrato das efemérides (spec 012, Estratégia 1): os pilares só conhecem
 * esta interface, nunca a biblioteca. Longitudes eclípticas tropicais em
 * graus, de 0 a 360.
 */
export const CORPOS = [
  'sol',
  'terra',
  'lua',
  'nodo_norte',
  'nodo_sul',
  'mercurio',
  'venus',
  'marte',
  'jupiter',
  'saturno',
  'urano',
  'netuno',
  'plutao',
] as const;

export type Corpo = (typeof CORPOS)[number];

export type Posicoes = Record<Corpo, number>;

export interface Casas {
  /** Cúspides das casas 1 a 12 (Placidus), na ordem. */
  cuspides: number[];
  ascendente: number;
  meioDoCeu: number;
}

export interface Coordenadas {
  latitude: number;
  longitude: number;
}

export interface Efemerides {
  /** Nome e versão, gravados em `calculadoCom` para saber o que recalcular. */
  readonly versao: string;
  /** Posições dos 13 corpos do Desenho Humano no instante (Personalidade). */
  posicoes(instante: Date): Posicoes;
  /** Posições no instante do Desenho: Sol 88° de arco solar antes. */
  posicoesDoDesenho(instante: Date): Posicoes;
  /** Casas Placidus, ascendente e meio do céu no instante e local. */
  casas(instante: Date, local: Coordenadas): Casas;
}

/** Normaliza um ângulo para 0 ≤ x < 360. */
export const normalizar = (graus: number) => ((graus % 360) + 360) % 360;
