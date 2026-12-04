import { periodosNumerologicos } from './periodos';

const p = (numero: number, inicio: number, fim: number | string) => ({
  numero,
  inicio,
  fim,
});

/** Mapas do NumWeb de pessoas fictícias (spec 012, Estratégia 4). */
describe('ciclos de vida, momentos decisivos e desafios', () => {
  it('25/11/1982 (Destino 11)', () => {
    expect(periodosNumerologicos('1982-11-25')).toEqual({
      ciclos_de_vida: [
        p(11, 1982, 2008),
        p(7, 2008, 2035),
        p(2, 2035, 'em diante'),
      ],
      momentos_decisivos: [
        p(9, 1982, 2008),
        p(9, 2008, 2017),
        p(9, 2017, 2026),
        p(22, 2026, 'em diante'),
      ],
      desafios: [p(5, 1982, 2008), p(5, 2008, 2035), p(0, 1982, 'em diante')],
    });
  });

  it('29/07/1990 (Destino 1)', () => {
    expect(periodosNumerologicos('1990-07-29')).toEqual({
      ciclos_de_vida: [
        p(7, 1990, 2026),
        p(11, 2026, 2053),
        p(1, 2053, 'em diante'),
      ],
      momentos_decisivos: [
        p(9, 1990, 2026),
        p(3, 2026, 2035),
        p(3, 2035, 2044),
        p(8, 2044, 'em diante'),
      ],
      desafios: [p(5, 1990, 2026), p(1, 2026, 2053), p(4, 1990, 'em diante')],
    });
  });

  it('11/02/2001 (Destino 7)', () => {
    expect(periodosNumerologicos('2001-02-11')).toEqual({
      ciclos_de_vida: [
        p(2, 2001, 2031),
        p(11, 2031, 2058),
        p(3, 2058, 'em diante'),
      ],
      momentos_decisivos: [
        p(4, 2001, 2031),
        p(5, 2031, 2040),
        p(9, 2040, 2049),
        p(5, 2049, 'em diante'),
      ],
      desafios: [p(0, 2001, 2031), p(1, 2031, 2058), p(1, 2001, 'em diante')],
    });
  });

  it('ciclos reduzem o mês 12 (→ 3) e mantêm o 11', () => {
    expect(
      periodosNumerologicos('1990-12-29').ciclos_de_vida.map((c) => c.numero),
    ).toEqual([3, 11, 1]);
  });
});
