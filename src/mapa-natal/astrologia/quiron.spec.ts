import { longitudeDeQuiron } from './quiron';

const ARCO_SEGUNDO = 1 / 3600;

describe('longitudeDeQuiron (tabela do JPL Horizons)', () => {
  it('igual ao astro.com: 08/05/1990, 09:00 UT → 12° Câncer 40′ 02″', () => {
    const graus = longitudeDeQuiron(new Date('1990-05-08T09:00:00Z'))!;
    expect(Math.abs(graus - (90 + 12 + 40 / 60 + 2 / 3600))).toBeLessThan(
      2 * ARCO_SEGUNDO,
    );
  });

  it('entre dois pontos da tabela, igual ao Horizons (01/03/1925, 07:00 UT)', () => {
    expect(
      Math.abs(
        longitudeDeQuiron(new Date('1925-03-01T07:00:00Z'))! - 21.6546335,
      ),
    ).toBeLessThan(ARCO_SEGUNDO);
  });

  it('fora de 1900–2060: null', () => {
    expect(longitudeDeQuiron(new Date('1899-06-01T00:00:00Z'))).toBeNull();
    expect(longitudeDeQuiron(new Date('2061-06-01T00:00:00Z'))).toBeNull();
  });
});
