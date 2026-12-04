import { EfemeridesFreeHumanDesign } from './efemerides-free-human-design';
import {
  MENSAGEM_SEM_CIDADE,
  preencherPilares,
  VERSAO_DAS_REGRAS,
} from './preencher';

const efemerides = new EfemeridesFreeHumanDesign();
const usuario = {
  id: 'user-1',
  fullName: 'Bárbara Farias da Cruz',
  birthDate: '2000-08-12',
  birthTime: '18:25',
  birthPlace: 'Belém-PA',
};

describe('preencherPilares (spec 012)', () => {
  it('monta os três DTOs com o userId e a versão do cálculo', () => {
    const r = preencherPilares(usuario, efemerides, '2026-12-04');
    expect(r['human-design']).toMatchObject({
      dto: { userId: 'user-1', tipo_aurico: 'Projetora', perfil: '2/4' },
      calculadoCom: `${VERSAO_DAS_REGRAS} + ${efemerides.versao}`,
    });
    expect(r.numerology).toMatchObject({
      dto: { userId: 'user-1', perfil: { motivacao: 6, expressao: 7 } },
      calculadoCom: VERSAO_DAS_REGRAS,
    });
    expect(r.astrology).toMatchObject({
      dto: { userId: 'user-1', triadeAstrologica: { sol: { signo: 'Leão' } } },
    });
  });

  it('usa o código IBGE quando há', () => {
    const r = preencherPilares(
      { ...usuario, birthPlace: 'texto qualquer', birthPlaceIbge: 1501402 },
      efemerides,
    );
    expect(r.astrology).toHaveProperty('dto');
  });

  it('sem município: Desenho Humano e Astrologia vazios com o motivo; Numerologia sai', () => {
    const r = preencherPilares(
      { ...usuario, birthPlace: 'Atlântida' },
      efemerides,
    );
    expect(r['human-design']).toEqual({ motivo: MENSAGEM_SEM_CIDADE });
    expect(r.astrology).toEqual({ motivo: MENSAGEM_SEM_CIDADE });
    expect(r.numerology).toHaveProperty('dto');
  });

  it('sem hora: Desenho Humano e Astrologia vazios com o motivo', () => {
    const r = preencherPilares({ ...usuario, birthTime: '' }, efemerides);
    expect(r['human-design']).toEqual({
      motivo: 'Informe a hora de nascimento.',
    });
  });

  it('sem data: nenhum pilar', () => {
    const r = preencherPilares(
      { ...usuario, birthDate: undefined },
      efemerides,
    );
    expect(r.numerology).toEqual({ motivo: 'Informe a data de nascimento.' });
    expect(r.astrology).toEqual({ motivo: 'Informe a data de nascimento.' });
  });
});
