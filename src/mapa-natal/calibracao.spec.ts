import { achatar, comparar, resumir } from './calibracao';

describe('calibração (comparação campo a campo)', () => {
  it('achatar transforma o documento em caminho → valor', () => {
    expect(achatar({ a: { b: 1, c: [{ d: 'x' }] }, e: null })).toEqual({
      'a.b': 1,
      'a.c.0.d': 'x',
      e: null,
    });
  });

  it('compara só os campos calculados que o registro tem preenchidos', () => {
    const gravado = { 'ativacoes.personalidade.sol': 4, perfil: '2/4', x: '' };
    const calculado = {
      'ativacoes.personalidade.sol': 4,
      perfil: '2/5',
      x: 'y',
      novo: 1,
    };
    expect(comparar(gravado, calculado)).toEqual([
      {
        campo: 'ativacoes.personalidade.sol',
        esperado: 4,
        calculado: 4,
        igual: true,
      },
      { campo: 'perfil', esperado: '2/4', calculado: '2/5', igual: false },
    ]);
  });

  it('texto compara sem caixa, sem acento e sem espaços nas pontas', () => {
    expect(comparar({ s: ' leao ' }, { s: 'Leão' })[0].igual).toBe(true);
  });

  it('resumir dá o acerto por campo', () => {
    const linhas = [
      ...comparar({ a: 1, b: 1 }, { a: 1, b: 2 }),
      ...comparar({ a: 1, b: 1 }, { a: 2, b: 1 }),
      ...comparar({ a: 1 }, { a: 1 }),
    ];
    expect(resumir(linhas)).toEqual([
      { campo: 'a', total: 3, acertos: 2 },
      { campo: 'b', total: 2, acertos: 1 },
    ]);
  });
});
