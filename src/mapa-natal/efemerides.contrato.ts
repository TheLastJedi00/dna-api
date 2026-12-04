import { CORPOS, Efemerides, normalizar } from './efemerides';

/**
 * Contrato que todo adaptador de `Efemerides` cumpre. Mapa de referência:
 * 12/08/2000, 18:25, Belém-PA (21:25 UTC), conferido com o registro feito à
 * mão pela Analista: Sol em Leão (portão 4), Lua em Capricórnio, ascendente
 * em Aquário, MC em Escorpião.
 */
export function contratoDasEfemerides(criar: () => Efemerides) {
  const efemerides = criar();
  const instante = new Date('2000-08-12T21:25:00Z');
  const belem = { latitude: -1.4554, longitude: -48.4898 };

  it('posições dos 13 corpos entre 0 e 360', () => {
    const p = efemerides.posicoes(instante);
    for (const corpo of CORPOS) {
      expect(p[corpo]).toBeGreaterThanOrEqual(0);
      expect(p[corpo]).toBeLessThan(360);
    }
  });

  it('Terra oposta ao Sol e Nodo Sul oposto ao Norte', () => {
    const p = efemerides.posicoes(instante);
    expect(normalizar(p.terra - p.sol)).toBeCloseTo(180, 6);
    expect(normalizar(p.nodo_sul - p.nodo_norte)).toBeCloseTo(180, 6);
  });

  it('Sol em Leão (≈ 140,45°) e Lua em Capricórnio', () => {
    const p = efemerides.posicoes(instante);
    expect(p.sol).toBeCloseTo(140.45, 1);
    expect(Math.floor(p.lua / 30)).toBe(9);
  });

  it('Desenho: Sol 88° antes do Sol de nascimento', () => {
    const sol = efemerides.posicoes(instante).sol;
    const desenho = efemerides.posicoesDoDesenho(instante).sol;
    expect(normalizar(sol - desenho)).toBeCloseTo(88, 2);
  });

  it('casas: 12 cúspides, ascendente em Aquário e MC em Escorpião', () => {
    const casas = efemerides.casas(instante, belem);
    expect(casas.cuspides).toHaveLength(12);
    expect(casas.cuspides[0]).toBeCloseTo(casas.ascendente, 6);
    expect(casas.cuspides[9]).toBeCloseTo(casas.meioDoCeu, 6);
    expect(Math.floor(casas.ascendente / 30)).toBe(10);
    expect(Math.floor(casas.meioDoCeu / 30)).toBe(7);
  });

  it('versão informada', () => {
    expect(efemerides.versao).toMatch(/\S+@\d/);
  });
}
