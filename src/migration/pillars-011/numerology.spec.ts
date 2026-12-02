import { migrarNumerologia } from './numerology';

const periodo = (inicio: number, fim: unknown, numero = 1) => ({
  inicio,
  fim,
  numero,
});

/** Documento já no formato da spec 011: não deve mudar nada. */
function doc(overrides: Record<string, unknown> = {}) {
  return {
    perfil: {
      motivacao: 1,
      impressao: 4,
      expressao: 11,
      destino: 12,
      missao: 3,
      data_natalicia: 6,
      numero_psiquico: 7,
      talento_oculto: 4,
    },
    ciclos_de_vida: [
      periodo(2000, 2033, 2),
      periodo(2033, 2060, 3),
      periodo(2060, 'em diante', 8),
    ],
    desafios: [
      periodo(2000, 2033, 1),
      periodo(2033, 2060, 4),
      periodo(2060, 'em diante', 5),
    ],
    momentos_decisivos: [
      periodo(2000, 2033, 1),
      periodo(2033, 2042, 5),
      periodo(2042, 2051, 7),
      periodo(2051, 'em diante', 11),
    ],
    ano_pessoal: {
      atual: { numero: 2, validade: 'de 13/08/2025 até 12/08/2026' },
      proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
    },
    extras: {
      tendencias_ocultas: [1, 2],
      respostas_subconscientes: 7,
      numeros_favoraveis: [1, 6, 12, 13, 19, 20, 26, 27],
    },
    ...overrides,
  };
}

describe('migrarNumerologia', () => {
  it('não muda documento que já está no formato novo', () => {
    expect(migrarNumerologia(doc())).toEqual({ mudancas: {}, pendencias: [] });
  });

  describe('validade do ano pessoal', () => {
    it('converte os dois formatos gravados no dev', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: 'até 12/08/26' },
            proximo: { numero: 3, validade: 'de 12/08/26 até 11/08/27' },
          },
        }),
      );
      expect(r.pendencias).toEqual([]);
      expect(r.mudancas).toEqual({
        'ano_pessoal.atual.validade': 'de 13/08/2025 até 12/08/2026',
        'ano_pessoal.proximo.validade': 'de 12/08/2026 até 11/08/2027',
      });
    });

    it('só o ano vira período pelo aniversário', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: '2026' },
            proximo: { numero: 3, validade: '2027' },
          },
        }),
        '1990-05-02',
      );
      expect(r.mudancas).toEqual({
        'ano_pessoal.atual.validade': 'de 02/05/2026 até 01/05/2027',
        'ano_pessoal.proximo.validade': 'de 02/05/2027 até 01/05/2028',
      });
    });

    it('aceita a data de nascimento em dd/mm/aaaa', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: '2026' },
            proximo: { numero: 3, validade: 'de 02/05/2027 até 01/05/2028' },
          },
        }),
        '02/05/1990',
      );
      expect(r.mudancas['ano_pessoal.atual.validade']).toBe(
        'de 02/05/2026 até 01/05/2027',
      );
    });

    it('só o ano, sem data de nascimento, vira pendência', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: '2026' },
            proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
          },
        }),
      );
      expect(r.mudancas).toEqual({});
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'ano_pessoal.atual.validade',
      ]);
    });

    it.each(['agosto', 'de 12/08/26 até 11/08/24'])(
      'texto que não vira período válido (%j) é pendência',
      (validade) => {
        const r = migrarNumerologia(
          doc({
            ano_pessoal: {
              atual: { numero: 2, validade },
              proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
            },
          }),
        );
        expect(r.mudancas).toEqual({});
        expect(r.pendencias.map((p) => p.campo)).toEqual([
          'ano_pessoal.atual.validade',
        ]);
      },
    );
  });

  describe('fim dos períodos', () => {
    it.each(['?', 'Em diante', 'diante', '-', ' em aberto '])(
      'último fim %j vira "em diante" (lista inteira no update)',
      (fim) => {
        const r = migrarNumerologia(
          doc({
            ciclos_de_vida: [
              periodo(2000, 2033, 2),
              periodo(2033, 2060, 3),
              periodo(2060, fim, 8),
            ],
          }),
        );
        expect(r.mudancas).toEqual({
          ciclos_de_vida: [
            periodo(2000, 2033, 2),
            periodo(2033, 2060, 3),
            periodo(2060, 'em diante', 8),
          ],
        });
      },
    );

    it('texto no meio da lista vira pendência', () => {
      const r = migrarNumerologia(
        doc({
          desafios: [
            periodo(2000, '?', 1),
            periodo(2033, 2060, 4),
            periodo(2060, 'em diante', 5),
          ],
        }),
      );
      expect(r.mudancas).toEqual({});
      expect(r.pendencias.map((p) => p.campo)).toEqual(['desafios.0.fim']);
    });

    it('período em idade (e não ano) vira pendência', () => {
      const r = migrarNumerologia(
        doc({
          ciclos_de_vida: [
            periodo(0, 28, 2),
            periodo(28, 56, 3),
            periodo(56, 'em diante', 8),
          ],
        }),
      );
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'ciclos_de_vida.0.inicio',
        'ciclos_de_vida.0.fim',
        'ciclos_de_vida.1.inicio',
        'ciclos_de_vida.1.fim',
        'ciclos_de_vida.2.inicio',
      ]);
    });
  });

  describe('faixas dos números', () => {
    it('relata o que está fora sem mudar', () => {
      const r = migrarNumerologia(
        doc({
          perfil: { ...doc().perfil, missao: 34 },
          desafios: [
            periodo(2000, 2033, 9),
            periodo(2033, 2060, 4),
            periodo(2060, 'em diante', 5),
          ],
          extras: {
            tendencias_ocultas: [100],
            respostas_subconscientes: 1,
            numeros_favoraveis: [1],
          },
        }),
      );
      expect(r.mudancas).toEqual({});
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'perfil.missao',
        'desafios.0.numero',
        'extras.tendencias_ocultas.0',
        'extras.respostas_subconscientes',
      ]);
    });
  });

  describe('formatos gravados em produção', () => {
    it('fim em texto numérico vira número e 2200+ no último vira "em diante"', () => {
      const r = migrarNumerologia(
        doc({
          ciclos_de_vida: [
            periodo(1991, '2021', 3),
            periodo(2021, '2048', 5),
            periodo(2048, '2220', 8),
          ],
          desafios: [
            periodo(1991, '2021', 1),
            periodo(2021, '2048', 2),
            periodo(2048, '2200', 3),
          ],
        }),
      );
      expect(r.pendencias).toEqual([]);
      expect(r.mudancas.ciclos_de_vida).toEqual([
        periodo(1991, 2021, 3),
        periodo(2021, 2048, 5),
        periodo(2048, 'em diante', 8),
      ]);
      expect(r.mudancas.desafios).toEqual([
        periodo(1991, 2021, 1),
        periodo(2021, 2048, 2),
        periodo(2048, 'em diante', 3),
      ]);
    });

    it('2200 no meio da lista não vira "em diante"', () => {
      const r = migrarNumerologia(
        doc({
          ciclos_de_vida: [
            periodo(2000, '2200', 3),
            periodo(2200, 'em diante', 5),
          ],
        }),
      );
      expect(r.mudancas.ciclos_de_vida).toEqual([
        periodo(2000, 2200, 3),
        periodo(2200, 'em diante', 5),
      ]);
    });

    it('validade só com a data do fim vira período quando é a véspera do aniversário', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: '10/12/2026' },
            proximo: { numero: 3, validade: '10/12/2027' },
          },
        }),
        '1991-12-11',
      );
      expect(r.pendencias).toEqual([]);
      expect(r.mudancas).toEqual({
        'ano_pessoal.atual.validade': 'de 11/12/2025 até 10/12/2026',
        'ano_pessoal.proximo.validade': 'de 11/12/2026 até 10/12/2027',
      });
    });

    it('data solta que não é a véspera do aniversário vira pendência', () => {
      const r = migrarNumerologia(
        doc({
          ano_pessoal: {
            atual: { numero: 2, validade: '10/12/2026' },
            proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
          },
        }),
        '1991-08-12',
      );
      expect(r.mudancas).toEqual({});
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'ano_pessoal.atual.validade',
      ]);
    });
  });
});
