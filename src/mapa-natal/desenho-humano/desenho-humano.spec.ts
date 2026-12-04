import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateHumanDesignDto } from '../../human-design/dto/create-human-design.dto';
import { EfemeridesFreeHumanDesign } from '../efemerides-free-human-design';
import { calcularDesenhoHumano } from './desenho-humano';

const efemerides = new EfemeridesFreeHumanDesign();

describe('calcularDesenhoHumano (DTO da spec 011)', () => {
  it('mapa real de 12/08/2000, 18:25, Belém: igual ao registro da Analista', () => {
    expect(
      calcularDesenhoHumano(
        'user-1',
        new Date('2000-08-12T21:25:00Z'),
        efemerides,
      ),
    ).toEqual({
      userId: 'user-1',
      tipo_aurico: 'Projetora',
      aura: 'Focalizada e Absorvente',
      energia: 'Não Energético',
      palavra_chave: 'Guia',
      estrategia: 'Aguardar os Convites',
      assinatura: 'Sucesso',
      tema_do_nao_ser: 'Amargura',
      autoridade: 'Autoprojetada',
      perfil: '2/4',
      centros_energeticos: {
        definidos: 'Ajna, Garganta, G',
        indefinidos: 'Cabeça, Coração, Sacral, Plexo Solar, Raiz',
        abertos: 'Baço',
      },
      canais: [
        { id: '13-33', nome: 'Canal do Prodígio' },
        { id: '23-43', nome: 'Canal da Estruturação' },
      ],
      ativacoes: {
        personalidade: { sol: 4, terra: 49, lua: 61 },
        desenho: { sol: 23, terra: 43, lua: 47 },
      },
      encarnacao: {
        portoes: '4/49 - 23/43',
        angulo: 'Ângulo Direito',
        grupo_de_destino: 'Pessoal',
        quarto_de_cruz: 'Quarto 3 - Dualidade',
        cruz: 'Cruz da Explicação 3',
      },
    });
  });

  it('mapa conferido no Maia Mechanics: 08/05/1990, 06:00, Belém', () => {
    const dto = calcularDesenhoHumano(
      'user-1',
      new Date('1990-05-08T09:00:00Z'),
      efemerides,
    );
    expect(dto).toMatchObject({
      perfil: '5/1',
      encarnacao: {
        portoes: '2/1 - 49/4',
        angulo: 'Ângulo Esquerdo',
        grupo_de_destino: 'Transpessoal',
        cruz: 'Cruz do Desafio 1',
      },
    });
  });

  it.each([
    '2000-08-12T21:25:00Z',
    '1990-05-08T09:00:00Z',
    '1982-11-25T15:00:00Z',
    '2001-02-11T03:30:00Z',
  ])('%s passa na validação do DTO', async (instante) => {
    const dto = calcularDesenhoHumano('user-1', new Date(instante), efemerides);
    expect(await validate(plainToInstance(CreateHumanDesignDto, dto))).toEqual(
      [],
    );
  });
});
