import { migrarDesenhoHumano } from './human-design';

/** Documento já no formato da spec 011: não deve mudar nada. */
function doc(overrides: Record<string, unknown> = {}) {
  return {
    tipo_aurico: 'Projetora',
    assinatura: 'Sucesso',
    tema_do_nao_ser: 'Amargura',
    autoridade: 'Autoprojetada',
    perfil: '2/4',
    centros_energeticos: {
      definidos: 'Ajna, Garganta, G',
      indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
      abertos: 'Baço',
    },
    canais: [{ id: '43-23', nome: 'Estruturação' }],
    ativacoes: {
      personalidade: { sol: 4, terra: 49, lua: 10 },
      desenho: { sol: 23, terra: 43, lua: 15 },
    },
    encarnacao: { portoes: '4/49 - 23/43' },
    ...overrides,
  };
}

describe('migrarDesenhoHumano', () => {
  it('não muda documento que já está no formato novo', () => {
    expect(migrarDesenhoHumano(doc())).toEqual({
      mudancas: {},
      pendencias: [],
    });
  });

  it('é idempotente: aplicar o resultado não gera nova mudança', () => {
    const antigo = doc({
      autoridade: 'Plexo Solar',
      perfil: '2 / 4',
      centros_energeticos: {
        definidos: 'Centro G, Garganta, Ajna',
        indefinidos: 'Cabeça, Ego/Coração, Plexo Solar, Raiz, Sacral',
        abertos: 'Esplênico',
      },
    });
    const { mudancas } = migrarDesenhoHumano(antigo);
    const migrado = {
      ...antigo,
      autoridade: mudancas.autoridade,
      perfil: mudancas.perfil,
      centros_energeticos: {
        definidos: mudancas['centros_energeticos.definidos'],
        indefinidos: mudancas['centros_energeticos.indefinidos'],
        abertos: mudancas['centros_energeticos.abertos'],
      },
    };
    expect(migrarDesenhoHumano(migrado).mudancas).toEqual({});
  });

  describe('autoridade', () => {
    it.each([
      ['Plexo Solar', 'Emocional'],
      ['Emocional - Plexo Solar', 'Emocional'],
      ['emocional', 'Emocional'],
      ['Baço', 'Esplênica'],
      ['Esplenica', 'Esplênica'],
      ['Coração', 'Ego'],
      ['Ego Manifestado', 'Ego'],
      ['Ambiente', 'Mental'],
      ['Nenhuma', 'Mental'],
      ['auto projetada', 'Autoprojetada'],
    ])('%j → %j', (antigo, novo) => {
      expect(
        migrarDesenhoHumano(doc({ autoridade: antigo })).mudancas.autoridade,
      ).toBe(novo);
    });

    it('vira pendência quando não reconhece, sem mudar', () => {
      const r = migrarDesenhoHumano(doc({ autoridade: 'Intuitiva' }));
      expect(r.mudancas).toEqual({});
      expect(r.pendencias).toEqual([
        expect.objectContaining({ campo: 'autoridade', valor: 'Intuitiva' }),
      ]);
    });
  });

  describe('centros', () => {
    it('converte os sinônimos do dev e ordena como a grade', () => {
      const r = migrarDesenhoHumano(
        doc({
          centros_energeticos: {
            definidos: 'Centro G, Garganta, Ajna',
            indefinidos: 'Cabeça, Ego/Coração, Plexo Solar, Raiz, Sacral',
            abertos: 'Esplênico',
          },
        }),
      );
      expect(r.pendencias).toEqual([]);
      expect(r.mudancas).toEqual({
        'centros_energeticos.definidos': 'Ajna, Garganta, G',
        'centros_energeticos.indefinidos':
          'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
        'centros_energeticos.abertos': 'Baço',
      });
    });

    it('"Todos" vira os nove e "Nenhum" vira vazio', () => {
      const r = migrarDesenhoHumano(
        doc({
          centros_energeticos: {
            definidos: 'Nenhum',
            indefinidos: 'Todos',
            abertos: 'Nenhum',
          },
        }),
      );
      expect(r.mudancas).toEqual({
        'centros_energeticos.definidos': '',
        'centros_energeticos.indefinidos':
          'Cabeça, Ajna, Garganta, G, Coração, Sacral, Plexo Solar, Baço, Raiz',
        'centros_energeticos.abertos': '',
      });
    });

    it.each([
      ['incompletos', 'Garganta', 'Cabeça', ''],
      [
        'com nome desconhecido',
        'Garganta, Lua',
        'Cabeça, Ajna, G, Coração, Sacral, Plexo Solar, Baço',
        'Raiz',
      ],
      ['repetidos', 'Todos', 'Raiz', ''],
    ])(
      'centros %s viram pendência, sem mudar',
      (_caso, definidos, indefinidos, abertos) => {
        const r = migrarDesenhoHumano(
          doc({ centros_energeticos: { definidos, indefinidos, abertos } }),
        );
        expect(r.mudancas).toEqual({});
        expect(r.pendencias.map((p) => p.campo)).toEqual([
          'centros_energeticos',
        ]);
      },
    );
  });

  describe('assinatura e tema do não-ser', () => {
    it('derivam do tipo áurico', () => {
      const r = migrarDesenhoHumano(
        doc({
          tipo_aurico: 'Refletora',
          assinatura: 'Alegria',
          tema_do_nao_ser: '',
        }),
      );
      expect(r.mudancas).toEqual({
        assinatura: 'Surpresa',
        tema_do_nao_ser: 'Decepção',
      });
    });

    it('tipo áurico fora da lista vira pendência', () => {
      const r = migrarDesenhoHumano(doc({ tipo_aurico: 'Gerador' }));
      expect(r.pendencias.map((p) => p.campo)).toContain('tipo_aurico');
    });
  });

  describe('perfil e formatos', () => {
    it('tira espaços do perfil', () => {
      expect(
        migrarDesenhoHumano(doc({ perfil: '2 / 4' })).mudancas.perfil,
      ).toBe('2/4');
    });

    it('perfil que não existe vira pendência', () => {
      const r = migrarDesenhoHumano(doc({ perfil: '7/3' }));
      expect(r.pendencias.map((p) => p.campo)).toEqual(['perfil']);
    });

    it('acerta o espaçamento dos portões', () => {
      expect(
        migrarDesenhoHumano(doc({ encarnacao: { portoes: '4/49-23/43' } }))
          .mudancas,
      ).toEqual({ 'encarnacao.portoes': '4/49 - 23/43' });
    });

    it('canal e ativação fora do formato viram pendência', () => {
      const r = migrarDesenhoHumano(
        doc({
          canais: [{ id: '43 23', nome: 'X' }],
          ativacoes: {
            personalidade: { sol: 65, terra: 49, lua: 10 },
            desenho: { sol: 23, terra: 43, lua: 15 },
          },
        }),
      );
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'canais.0.id',
        'ativacoes.personalidade.sol',
      ]);
    });
  });

  describe('formatos gravados em produção', () => {
    it('canal gravado como texto "53-42: Nome" vira { id, nome }', () => {
      const r = migrarDesenhoHumano(
        doc({
          canais: ['53-42: Canal da Maturação', '43-23: Canal da Estruturação'],
        }),
      );
      expect(r.mudancas.canais).toEqual([
        { id: '53-42', nome: 'Canal da Maturação' },
        { id: '43-23', nome: 'Canal da Estruturação' },
      ]);
      expect(r.pendencias).toEqual([]);
    });

    it('canal em texto fora do formato vira pendência e nada muda', () => {
      const r = migrarDesenhoHumano(doc({ canais: ['Canal da Maturação'] }));
      expect(r.mudancas.canais).toBeUndefined();
      expect(r.pendencias.map((p) => p.campo)).toEqual(['canais.0']);
    });

    it('ativação gravada como texto vira número', () => {
      const r = migrarDesenhoHumano(
        doc({
          ativacoes: {
            personalidade: { sol: '4', terra: '49', lua: '47' },
            desenho: { sol: 23, terra: 43, lua: '3' },
          },
        }),
      );
      expect(r.mudancas).toEqual({
        'ativacoes.personalidade.sol': 4,
        'ativacoes.personalidade.terra': 49,
        'ativacoes.personalidade.lua': 47,
        'ativacoes.desenho.lua': 3,
      });
      expect(r.pendencias).toEqual([]);
    });

    it('ativação em texto fora de 1 a 64 continua pendência', () => {
      const r = migrarDesenhoHumano(
        doc({
          ativacoes: {
            personalidade: { sol: '65', terra: 49, lua: 10 },
            desenho: { sol: 23, terra: 43, lua: 15 },
          },
        }),
      );
      expect(r.mudancas).toEqual({});
      expect(r.pendencias.map((p) => p.campo)).toEqual([
        'ativacoes.personalidade.sol',
      ]);
    });

    it('abertos "N/A" com os 9 centros nos outros grupos é "nenhum"', () => {
      const r = migrarDesenhoHumano(
        doc({
          centros_energeticos: {
            definidos: 'Cabeça, Ajna, Esplênico, Raiz',
            indefinidos: 'Garganta, Centro G, Ego, Sacral, Plexo Solar',
            abertos: 'N/A',
          },
        }),
      );
      expect(r.pendencias).toEqual([]);
      expect(r.mudancas).toEqual({
        'centros_energeticos.definidos': 'Cabeça, Ajna, Baço, Raiz',
        'centros_energeticos.indefinidos':
          'Garganta, G, Coração, Sacral, Plexo Solar',
        'centros_energeticos.abertos': '',
      });
    });
  });
});
