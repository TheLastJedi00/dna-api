import { numerosDoNome } from './nome';

/** Mapas do NumWeb de pessoas fictícias (spec 012, Estratégia 4). */
describe('Motivação, Impressão e Expressão', () => {
  it.each([
    ['Maria da Conceição Araújo', 9, 3, 3],
    ['Yasmin Ângela de Sá', 7, 3, 1],
    ['Kauã Wesley Lima', 6, 3, 9],
    ['Jorge Ramos', 11, 6, 8], // Motivação 20, mas Jorge 3 + Ramos 8 = 11
    ['Carla Nunes', 4, 3, 7],
    ['Marcos Freitas', 6, 2, 8], // Impressão 29 → 11 → 2 (sem mestre)
    ['Ana Silva Freitas', 11, 7, 9],
    ['Ana Souza Pires', 22, 1, 5],
    ['Ana Silva Teixeira', 8, 2, 1],
    ['Ana Souza Dias', 9, 4, 22], // Expressão 40, mas 7 + 6 + 9 = 22
    ['Ana Silva Ramos', 3, 8, 11],
    ['Hugo Barros', 3, 8, 11],
  ])('%s → %i / %i / %i', (nome, motivacao, impressao, expressao) => {
    expect(numerosDoNome(nome)).toEqual({ motivacao, impressao, expressao });
  });
});
