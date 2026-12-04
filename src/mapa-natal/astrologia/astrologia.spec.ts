import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateAstrologyDto } from '../../astrology/dto/create-astrology.dto';
import { EfemeridesFreeHumanDesign } from '../efemerides-free-human-design';
import { calcularAstrologia, listarPlanetas } from './astrologia';

const efemerides = new EfemeridesFreeHumanDesign();
const BELEM = { latitude: -1.4554, longitude: -48.4898 };
const INSTANTE = new Date('2000-08-12T21:25:00Z'); // 12/08/2000, 18:25, Belém

describe('listarPlanetas', () => {
  it('mesmo signo do ponto sem sufixo; outros signos com "em <Signo>"', () => {
    expect(
      listarPlanetas('Leão', [
        { nome: 'Mercúrio', signo: 'Leão' },
        { nome: 'Marte', signo: 'Leão' },
        { nome: 'Nodo Norte', signo: 'Câncer' },
      ]),
    ).toBe('Mercúrio e Marte, Nodo Norte em Câncer');
  });

  it('três nomes: "A, B e C"; nenhum: null', () => {
    expect(
      listarPlanetas('Áries', [
        { nome: 'Sol', signo: 'Touro' },
        { nome: 'Lua', signo: 'Touro' },
        { nome: 'Vênus', signo: 'Touro' },
      ]),
    ).toBe('Sol, Lua e Vênus em Touro');
    expect(listarPlanetas('Áries', [])).toBeNull();
  });
});

describe('calcularAstrologia (DTO da spec 011)', () => {
  const dto = calcularAstrologia('user-1', INSTANTE, BELEM, efemerides);

  it('mapa real do dev: tríade, casas e cúspides iguais ao registro', () => {
    expect(dto.triadeAstrologica).toEqual({
      sol: {
        signo: 'Leão',
        casaAstrologica: 6,
        planetas: 'Mercúrio e Marte, Nodo Norte em Câncer',
      },
      ascendente: { signo: 'Aquário', casaAstrologica: 1, planetas: null },
      lua: {
        signo: 'Capricórnio',
        casaAstrologica: 12,
        planetas: 'Urano e Netuno em Aquário',
      },
    });
    expect(dto.meioDoCeu).toEqual({
      signo: 'Escorpião',
      casaAstrologica: 10,
      planetas: 'Plutão em Sagitário',
    });
    expect(dto.dinheiro).toEqual({
      signo: 'Peixes',
      casaAstrologica: 2,
      planetas: null,
    });
    expect(dto.comunicacao).toEqual({
      signo: 'Áries',
      casaAstrologica: 3,
      planetas: null,
    });
  });

  it('elementos saem zerados: a Analista preenche na revisão (4.7)', () => {
    expect(dto.elementos).toEqual({ fogo: 0, terra: 0, ar: 0, agua: 0 });
  });

  it('elementos dos 10 planetas, quando pedido', () => {
    expect(
      calcularAstrologia('user-1', INSTANTE, BELEM, efemerides, {
        elementos: ['planetas'],
      }).elementos,
    ).toEqual({ fogo: 4, terra: 2, ar: 4, agua: 0 });
  });

  it('elementos com Ascendente, MC e Nodo Norte (como no registro do dev: 5/2/5/2 menos Quíron)', () => {
    expect(
      calcularAstrologia('user-1', INSTANTE, BELEM, efemerides, {
        elementos: ['planetas', 'nodo_norte', 'ascendente', 'meio_do_ceu'],
      }).elementos,
    ).toEqual({ fogo: 4, terra: 2, ar: 5, agua: 2 });
  });

  it('sem Nodo Norte nos planetas da casa, quando pedido', () => {
    expect(
      calcularAstrologia('user-1', INSTANTE, BELEM, efemerides, {
        nodoNasCasas: false,
      }).triadeAstrologica.sol.planetas,
    ).toBe('Mercúrio e Marte');
  });

  it('passa na validação do DTO', async () => {
    expect(await validate(plainToInstance(CreateAstrologyDto, dto))).toEqual(
      [],
    );
  });
});
