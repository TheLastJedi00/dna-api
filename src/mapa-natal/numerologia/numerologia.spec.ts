import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateNumerologyDto } from '../../numerology/dto/create-numerology.dto';
import { calcularNumerologia } from './numerologia';

const HOJE = '2026-12-02';

describe('calcularNumerologia (DTO da spec 011)', () => {
  it.each([
    ['Maria da Conceição Araújo', '1982-11-25'],
    ['Yasmin Ângela de Sá', '1990-07-29'],
    ['Kauã Wesley Lima', '2001-02-11'],
    ['Jorge Ramos', '1990-09-10'],
    ['Ana Souza Dias', '1982-11-25'],
    ['Pessoa de Vinte e Nove', '1992-02-29'],
  ])('%s passa na validação do DTO', async (nome, data) => {
    const dto = calcularNumerologia('user-1', nome, data, HOJE);
    const erros = await validate(plainToInstance(CreateNumerologyDto, dto));
    expect(erros).toEqual([]);
  });

  it('Maria da Conceição Araújo, 25/11/1982: mapa completo do NumWeb', () => {
    expect(
      calcularNumerologia(
        'user-1',
        'Maria da Conceição Araújo',
        '1982-11-25',
        HOJE,
      ),
    ).toEqual({
      userId: 'user-1',
      perfil: {
        motivacao: 9,
        impressao: 3,
        expressao: 3,
        destino: 11,
        missao: 5,
        data_natalicia: 25,
        numero_psiquico: 7,
        talento_oculto: 3,
      },
      ciclos_de_vida: [
        { numero: 11, inicio: 1982, fim: 2008 },
        { numero: 7, inicio: 2008, fim: 2035 },
        { numero: 2, inicio: 2035, fim: 'em diante' },
      ],
      desafios: [
        { numero: 5, inicio: 1982, fim: 2008 },
        { numero: 5, inicio: 2008, fim: 2035 },
        { numero: 0, inicio: 1982, fim: 'em diante' },
      ],
      momentos_decisivos: [
        { numero: 9, inicio: 1982, fim: 2008 },
        { numero: 9, inicio: 2008, fim: 2017 },
        { numero: 9, inicio: 2017, fim: 2026 },
        { numero: 22, inicio: 2026, fim: 'em diante' },
      ],
      ano_pessoal: {
        atual: { numero: 1, validade: 'de 25/11/2026 até 24/11/2027' },
        proximo: { numero: 2, validade: 'de 25/11/2027 até 24/11/2028' },
      },
      extras: {
        tendencias_ocultas: [1],
        respostas_subconscientes: 8,
        numeros_favoraveis: [1, 7, 14, 15, 22, 23, 30, 31],
      },
    });
  });
});
