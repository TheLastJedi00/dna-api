import { letrasDoNome, somaDe, valorDaLetra } from './letras';

describe('letras (Numerologia Cabalística, spec 012 Estratégia 4)', () => {
  it.each([
    ['A', 1],
    ['B', 2],
    ['C', 3],
    ['D', 4],
    ['E', 5],
    ['F', 8],
    ['G', 3],
    ['H', 5],
    ['I', 1],
    ['J', 1],
    ['K', 2],
    ['L', 3],
    ['M', 4],
    ['N', 5],
    ['O', 7],
    ['P', 8],
    ['Q', 1],
    ['R', 2],
    ['S', 3],
    ['T', 4],
    ['U', 6],
    ['V', 6],
    ['W', 6],
    ['X', 6],
    ['Y', 1],
    ['Z', 7],
  ])('%s = %i', (letra, valor) => {
    expect(valorDaLetra(letra)).toBe(valor);
    expect(valorDaLetra(letra.toLowerCase())).toBe(valor);
  });

  it.each([
    ['á', 3], // agudo +2
    ['é', 7],
    ['ú', 8],
    ['ã', 4], // til +3
    ['õ', 10],
    ['â', 8], // circunflexo +7
    ['ê', 12],
    ['à', 2], // grave ×2 (planilha da Analista)
    ['ü', 12], // trema ×2
    ['å', 8], // bolinha +7
    ['ç', 6],
    ['Ç', 6],
  ])('acento: %s = %i', (letra, valor) => {
    expect(valorDaLetra(letra)).toBe(valor);
  });

  it('separa as palavras e marca vogais (Y é vogal)', () => {
    expect(letrasDoNome('Yasmin Sá')).toEqual([
      [
        { valor: 1, vogal: true },
        { valor: 1, vogal: true },
        { valor: 3, vogal: false },
        { valor: 4, vogal: false },
        { valor: 1, vogal: true },
        { valor: 5, vogal: false },
      ],
      [
        { valor: 3, vogal: false },
        { valor: 3, vogal: true },
      ],
    ]);
  });

  it('apóstrofo soma 2 à letra anterior', () => {
    // D'Ávila: D (4 + 2) Á (3) V I L A
    expect(letrasDoNome("D'Ávila")[0].map((l) => l.valor)).toEqual([
      6, 3, 6, 1, 3, 1,
    ]);
  });

  it('partículas contam (estão no nome registrado)', () => {
    expect(letrasDoNome('Maria da Conceição Araújo')).toHaveLength(4);
  });

  it('Maria da Conceição Araújo: vogais 45, consoantes 30, total 75', () => {
    const letras = letrasDoNome('Maria da Conceição Araújo').flat();
    expect(somaDe(letras.filter((l) => l.vogal))).toBe(45);
    expect(somaDe(letras.filter((l) => !l.vogal))).toBe(30);
    expect(somaDe(letras)).toBe(75);
  });

  it('hífen separa palavras; ponto e espaços repetidos são ignorados', () => {
    expect(letrasDoNome('  Ana-Maria  J. ').map((p) => p.length)).toEqual([
      3, 5, 1,
    ]);
  });
});
