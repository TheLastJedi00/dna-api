import { Astrology } from '../astrology/entities/astrology.entity';
import { HumanDesign } from '../human-design/entities/human-design.model';
import { Numerology } from '../numerology/entities/numerology.entity';
import { estaARevisar, origemDe } from './revisao';

const CAMPOS = {
  origem: 'automatico',
  revisao: 'a_revisar',
  calculadoCom: 'regras-012@1',
} as const;

describe('campos de revisão dos pilares (spec 012, Estratégia 5)', () => {
  it.each([
    ['human-design', new HumanDesign({ userId: 'u1', ...CAMPOS })],
    ['numerology', new Numerology({ userId: 'u1', ...CAMPOS })],
    ['astrology', new Astrology({ userId: 'u1', ...CAMPOS })],
  ])('%s guarda os campos e o prompt não muda', (_, pilar) => {
    expect(pilar).toMatchObject(CAMPOS);
    expect(pilar.toPrompt()).not.toMatch(/automatico|a_revisar|regras-012/);
  });

  it('registro antigo, sem origem, é manual e não está a revisar', () => {
    const antigo = new HumanDesign({ userId: 'u1' });
    expect(origemDe(antigo)).toBe('manual');
    expect(estaARevisar(antigo)).toBe(false);
  });

  it('automático a revisar', () => {
    const pilar = new Numerology({ userId: 'u1', ...CAMPOS });
    expect(origemDe(pilar)).toBe('automatico');
    expect(estaARevisar(pilar)).toBe(true);
  });
});
