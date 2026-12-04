import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateUserDto } from './create-user.dto';
import { UpdateUserDto } from './update-user.dto';
import { User } from '../entities/user.entity';

const base = {
  fullName: 'Pessoa Fictícia',
  email: 'pessoa@exemplo.com',
  birthDate: '1990-05-08',
  birthTime: '06:00',
  birthPlace: 'Belém-PA',
};

const erros = async (cls: new () => object, payload: object) =>
  (await validate(plainToInstance(cls, payload))).map((e) => e.property);

describe('birthPlaceIbge (spec 012, Estratégia 3)', () => {
  it('é opcional no cadastro (cadastros pelo front antigo continuam valendo)', async () => {
    expect(await erros(CreateUserDto, base)).toEqual([]);
  });

  it('aceita o código de um município da base', async () => {
    expect(
      await erros(CreateUserDto, { ...base, birthPlaceIbge: 1501402 }),
    ).toEqual([]);
    expect(await erros(UpdateUserDto, { birthPlaceIbge: 1501402 })).toEqual([]);
  });

  it.each([9999999, '1501402', 1.5])(
    'recusa código fora da base ou que não é inteiro (%p)',
    async (birthPlaceIbge) => {
      expect(await erros(CreateUserDto, { ...base, birthPlaceIbge })).toEqual([
        'birthPlaceIbge',
      ]);
    },
  );

  it('a entidade guarda o código', () => {
    const user = new User({ ...base, birthPlaceIbge: 1501402 }, 'u1');
    expect(user.birthPlaceIbge).toBe(1501402);
  });

  it('editar o código atualiza a entidade', () => {
    const user = new User(base, 'u1');
    user.applyUpdate({ birthPlace: 'Ananindeua-PA', birthPlaceIbge: 1500800 });
    expect(user.birthPlaceIbge).toBe(1500800);
  });

  it('trocar o texto do local sem mandar o código limpa o código antigo', () => {
    const user = new User({ ...base, birthPlaceIbge: 1501402 }, 'u1');
    user.applyUpdate({ birthPlace: 'Curitiba-PR' });
    expect(user.birthPlaceIbge).toBeUndefined();
  });
});
