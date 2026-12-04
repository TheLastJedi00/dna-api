import { perfilNumerologico } from './perfil';

/** Mapas do NumWeb de pessoas fictícias (spec 012, Estratégia 4). */
describe('perfil numerológico', () => {
  it.each([
    ['Maria da Conceição Araújo', '1982-11-25', 11, 5, 3, 7, 25],
    ['Yasmin Ângela de Sá', '1990-07-29', 1, 2, 8, 2, 29],
    ['Kauã Wesley Lima', '2001-02-11', 7, 7, 6, 2, 11],
  ])(
    '%s (%s): destino %i, missão %i, talento %i, psíquico %i, data natalícia %i',
    (nome, data, destino, missao, talento, psiquico, natalicia) => {
      expect(perfilNumerologico(nome, data)).toMatchObject({
        destino,
        missao,
        talento_oculto: talento,
        numero_psiquico: psiquico,
        data_natalicia: natalicia,
      });
    },
  );

  it.each([
    ['Jorge Ramos', '1990-09-10', 11, 1, 1],
    ['Carla Nunes', '1990-02-25', 1, 8, 11],
    ['Marcos Freitas', '1990-11-10', 22, 3, 5],
    ['Ana Silva Freitas', '1982-11-25', 11, 2, 2],
    ['Ana Souza Pires', '1982-11-25', 11, 7, 9],
    ['Ana Silva Teixeira', '1982-11-25', 11, 3, 9],
    ['Ana Souza Dias', '1982-11-25', 11, 6, 4], // 22 + 11 = 33 → 6
    ['Ana Silva Ramos', '1982-11-25', 11, 22, 5], // 11 + 11 = 22
    ['Hugo Barros', '1990-06-10', 8, 1, 5],
  ])(
    '2ª rodada — %s (%s): destino %i, missão %i, talento %i',
    (nome, data, destino, missao, talento) => {
      expect(perfilNumerologico(nome, data)).toMatchObject({
        destino,
        missao,
        talento_oculto: talento,
      });
    },
  );

  it('traz também Motivação, Impressão e Expressão', () => {
    expect(
      perfilNumerologico('Maria da Conceição Araújo', '1982-11-25'),
    ).toEqual({
      motivacao: 9,
      impressao: 3,
      expressao: 3,
      destino: 11,
      missao: 5,
      data_natalicia: 25,
      numero_psiquico: 7,
      talento_oculto: 3,
    });
  });
});
