import { contratoDasEfemerides } from './efemerides.contrato';
import { EfemeridesFreeHumanDesign } from './efemerides-free-human-design';

describe('EfemeridesFreeHumanDesign', () => {
  contratoDasEfemerides(() => new EfemeridesFreeHumanDesign());

  it('usa só o backend MIT (astronomia), nunca a Swiss Ephemeris', () => {
    expect(new EfemeridesFreeHumanDesign().versao).toBe(
      'free-human-design@2.0.0/astronomia',
    );
  });
});
