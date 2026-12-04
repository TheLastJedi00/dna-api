import { casaDe, portaoELinha, signoDe } from './roda';

describe('roda dos portões', () => {
  it.each([
    [302, 41, 1], // a roda começa no portão 41 a 2° de Aquário
    [301.99, 60, 6],
    [140.45, 4, 2], // Sol de 12/08/2000 18:25 Belém (registro: portão 4)
    [320.45, 49, 2],
    [47.52, 2, 5], // Sol do mapa do Maia Mechanics (Defiance 1, perfil 5/1)
    [319.52, 49, 1],
  ])('%p° → portão %i, linha %i', (longitude, portao, linha) => {
    expect(portaoELinha(longitude)).toEqual({ portao, linha });
  });

  it('cada portão aparece uma vez em 64 fatias de 5,625°', () => {
    const portoes = new Set(
      Array.from(
        { length: 64 },
        (_, i) => portaoELinha(302 + i * 5.625 + 1).portao,
      ),
    );
    expect(portoes.size).toBe(64);
  });
});

describe('signoDe', () => {
  it.each([
    [0, 'Áries'],
    [140.45, 'Leão'],
    [294.9, 'Capricórnio'],
    [322.4, 'Aquário'],
    [359.99, 'Peixes'],
  ])('%p° → %s', (longitude, signo) => {
    expect(signoDe(longitude)).toBe(signo);
  });
});

describe('casaDe (Placidus)', () => {
  // Cúspides de 12/08/2000 18:25 Belém
  const cuspides = [
    322.4, 353.9, 26.2, 56.7, 85.0, 112.9, 142.4, 173.9, 206.2, 236.7, 265.0,
    292.9,
  ];
  it.each([
    [140.45, 6], // Sol
    [294.92, 12], // Lua
    [250.17, 10], // Plutão
    [322.4, 1], // na cúspide, já é a casa
    [0, 2], // casa que atravessa 0°
  ])('%p° → casa %i', (longitude, casa) => {
    expect(casaDe(longitude, cuspides)).toBe(casa);
  });
});
