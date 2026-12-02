import { migrarAstrologia } from './astrology';

const ponto = (signo: string, casaAstrologica: number) => ({
  signo,
  casaAstrologica,
  planetas: null,
});

/** Documento já no formato da spec 011 (valores do dev). */
function doc(overrides: Record<string, unknown> = {}) {
  return {
    triadeAstrologica: {
      sol: ponto('Leão', 10),
      ascendente: ponto('Escorpião', 1),
      lua: ponto('Peixes', 3),
    },
    meioDoCeu: ponto('Leão', 10),
    dinheiro: ponto('Capricórnio', 2),
    comunicacao: ponto('Áries', 6),
    elementos: { fogo: 2, terra: 5, ar: 2, agua: 5 },
    ...overrides,
  };
}

describe('migrarAstrologia', () => {
  it('não muda documento que já está no formato novo', () => {
    expect(migrarAstrologia(doc())).toEqual({ mudancas: {}, pendencias: [] });
  });

  it.each([
    ['aries', 'Áries'],
    ['ARIES', 'Áries'],
    [' gemeos ', 'Gêmeos'],
    ['capricornio', 'Capricórnio'],
  ])('signo %j → %j', (antigo, novo) => {
    const r = migrarAstrologia(doc({ dinheiro: ponto(antigo, 2) }));
    expect(r.mudancas).toEqual({ 'dinheiro.signo': novo });
  });

  it('acerta o signo dentro da tríade', () => {
    const r = migrarAstrologia(
      doc({
        triadeAstrologica: {
          ...doc().triadeAstrologica,
          lua: ponto('peixes', 3),
        },
      }),
    );
    expect(r.mudancas).toEqual({ 'triadeAstrologica.lua.signo': 'Peixes' });
  });

  it('signo desconhecido, casa e elemento fora da faixa viram pendência', () => {
    const r = migrarAstrologia(
      doc({
        meioDoCeu: ponto('Ofiúco', 13),
        elementos: { fogo: 2, terra: 11, ar: 2, agua: 5 },
      }),
    );
    expect(r.mudancas).toEqual({});
    expect(r.pendencias.map((p) => p.campo)).toEqual([
      'meioDoCeu.signo',
      'meioDoCeu.casaAstrologica',
      'elementos.terra',
    ]);
  });
});
