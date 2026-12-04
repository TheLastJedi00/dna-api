import { anoPessoal, extrasDoNome, hojeEmBrasilia } from './extras';

/** Mapas do NumWeb de pessoas fictícias (spec 012, Estratégia 4). */
describe('lições cármicas, respostas subconscientes e tendências ocultas', () => {
  it.each([
    ['Maria da Conceição Araújo', [9], 8, [1]],
    ['Yasmin Ângela de Sá', [2, 6, 7, 9], 5, [1, 3, 5]],
    ['Kauã Wesley Lima', [7, 8, 9], 6, [1]],
  ])('%s', (nome, licoes, respostas, tendencias) => {
    expect(extrasDoNome(nome)).toEqual({
      licoes_carmicas: licoes,
      respostas_subconscientes: respostas,
      tendencias_ocultas: tendencias,
    });
  });
});

describe('ano pessoal (pelo último aniversário)', () => {
  const HOJE = '2026-12-02';

  it.each([
    [
      '1982-11-25',
      1,
      'de 25/11/2026 até 24/11/2027',
      2,
      'de 25/11/2027 até 24/11/2028',
    ],
    [
      '1990-07-29',
      1,
      'de 29/07/2026 até 28/07/2027',
      2,
      'de 29/07/2027 até 28/07/2028',
    ],
    [
      '2001-02-11',
      5,
      'de 11/02/2026 até 10/02/2027',
      6,
      'de 11/02/2027 até 10/02/2028',
    ],
    // Antes do aniversário vale o ano anterior (Gabriela Mendes: 5, não 6)
    [
      '1990-12-20',
      5,
      'de 20/12/2025 até 19/12/2026',
      6,
      'de 20/12/2026 até 19/12/2027',
    ],
  ])(
    '%s em 02/12/2026',
    (data, atual, validadeAtual, proximo, validadeProximo) => {
      expect(anoPessoal(data, HOJE)).toEqual({
        atual: { numero: atual, validade: validadeAtual },
        proximo: { numero: proximo, validade: validadeProximo },
      });
    },
  );

  it('no dia do aniversário já vale o ano novo', () => {
    expect(anoPessoal('1990-12-02', HOJE).atual.validade).toBe(
      'de 02/12/2026 até 01/12/2027',
    );
  });

  it('hoje é a data de Brasília', () => {
    // 03:00 UTC de 03/12 ainda é 02/12 em Brasília
    expect(hojeEmBrasilia(new Date('2026-12-03T02:30:00Z'))).toBe('2026-12-02');
  });
});
