/** Os 12 signos, como o formulário e o prompt usam (spec 011). */
export const SIGNOS = [
  'Áries',
  'Touro',
  'Gêmeos',
  'Câncer',
  'Leão',
  'Virgem',
  'Libra',
  'Escorpião',
  'Sagitário',
  'Capricórnio',
  'Aquário',
  'Peixes',
] as const;

export const CASAS = [1, 12] as const;

/**
 * Quantos pontos o mapa tem em cada elemento: os 14 da tabela do astro.com
 * (10 planetas, Nodo, Quíron, Ascendente e MC; spec 012, decisão 12).
 */
export const PLANETAS_POR_ELEMENTO = [0, 14] as const;
