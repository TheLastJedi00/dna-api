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

/** Quantos planetas o mapa tem em cada elemento (decisão 8). */
export const PLANETAS_POR_ELEMENTO = [0, 10] as const;
