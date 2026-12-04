import {
  canaisDefinidos,
  CENTRO_DO_PORTAO,
  centrosDefinidos,
  gruposDeCentros,
  PARES_DOS_CANAIS,
} from './bodygraph';

// Portões do mapa real de 12/08/2000, 18:25, Belém (Personalidade + Desenho)
const PORTOES = new Set([
  4, 49, 61, 62, 33, 40, 31, 16, 8, 13, 41, 9, 23, 43, 47, 56, 60, 2, 5,
]);

describe('bodygraph', () => {
  it('64 portões, cada um num centro; 36 canais', () => {
    expect(Object.keys(CENTRO_DO_PORTAO)).toHaveLength(64);
    expect(PARES_DOS_CANAIS).toHaveLength(36);
  });

  it('canais completos: os dois portões ativados', () => {
    expect(canaisDefinidos(PORTOES)).toEqual([
      [13, 33],
      [23, 43],
    ]);
  });

  it('centros definidos pelos canais', () => {
    expect(
      [
        ...centrosDefinidos([
          [13, 33],
          [23, 43],
        ]),
      ].sort(),
    ).toEqual(['Ajna', 'G', 'Garganta'].sort());
  });

  it('indefinido tem portão ativado; aberto não tem nenhum (registro: Baço aberto)', () => {
    const definidos = centrosDefinidos(canaisDefinidos(PORTOES));
    expect(gruposDeCentros(PORTOES, definidos)).toEqual({
      definidos: 'Ajna, Garganta, G',
      indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
      abertos: 'Baço',
    });
  });

  it('sem nenhum canal, grupo de definidos fica vazio', () => {
    const portoes = new Set([1, 2, 3]);
    expect(gruposDeCentros(portoes, new Set())).toEqual({
      definidos: '',
      indefinidos: 'G, Sacral',
      abertos: 'Cabeça, Ajna, Garganta, Coração, Plexo Solar, Baço, Raiz',
    });
  });
});
