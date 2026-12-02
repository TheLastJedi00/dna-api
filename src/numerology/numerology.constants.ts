/**
 * Faixas da Numerologia (spec 011, decisões 11 e 12), fonte única para os
 * DTOs e para o script de repopulação.
 */
export const FAIXAS = {
  /** Perfil, ciclos de vida e momentos decisivos. */
  numero: [1, 33],
  desafio: [0, 8],
  /** Início e fim dos períodos: são anos, não idades. */
  ano: [1900, 2200],
  anoPessoal: [1, 9],
  /** Tendências ocultas e números favoráveis. */
  lista: [1, 99],
  respostasSubconscientes: [2, 9],
} as const satisfies Record<string, readonly [number, number]>;

/** Fim do último período de cada lista, quando ele não fecha. */
export const EM_DIANTE = 'em diante';
