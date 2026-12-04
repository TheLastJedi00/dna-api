import { EfemeridesFreeHumanDesign } from '../../mapa-natal/efemerides-free-human-design';
import { elementosEmBranco, planejarElementos } from './elementos';

const efemerides = new EfemeridesFreeHumanDesign();
// Mapa fictício conferido no astro.com: 08/05/1990, 06:00, Belém-PA → 1/6/2/5.
const usuario = {
  id: 'u1',
  birthDate: '1990-05-08',
  birthTime: '06:00',
  birthPlace: 'Belém-PA',
};
const zerados = { fogo: 0, terra: 0, ar: 0, agua: 0 };

describe('elementosEmBranco', () => {
  it('ausentes ou todos zerados: em branco', () => {
    expect(elementosEmBranco(undefined)).toBe(true);
    expect(elementosEmBranco(zerados)).toBe(true);
  });

  it('algum valor preenchido: não mexe', () => {
    expect(elementosEmBranco({ ...zerados, agua: 1 })).toBe(false);
  });
});

describe('planejarElementos', () => {
  it('em branco: calcula com os 14 pontos do astro.com', () => {
    expect(
      planejarElementos({ elementos: zerados }, usuario, efemerides),
    ).toEqual({ elementos: { fogo: 1, terra: 6, ar: 2, agua: 5 } });
  });

  it('já preenchido: nada a fazer', () => {
    expect(
      planejarElementos(
        { elementos: { fogo: 2, terra: 5, ar: 2, agua: 5 } },
        usuario,
        efemerides,
      ),
    ).toBeNull();
  });

  it('sem usuário ou sem dados de nascimento: motivo, sem gravar', () => {
    expect(
      planejarElementos({ elementos: zerados }, undefined, efemerides),
    ).toEqual({
      motivo: 'usuário não encontrado',
    });
    expect(
      planejarElementos(
        { elementos: zerados },
        { ...usuario, birthTime: undefined },
        efemerides,
      ),
    ).toEqual({ motivo: 'Informe a hora de nascimento.' });
  });
});
