import { NotFoundException } from '@nestjs/common';
import { ROLES_KEY } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { PreenchimentoController } from './preenchimento.controller';

describe('PreenchimentoController', () => {
  const usuario = { id: 'user-1', fullName: 'Ana', birthDate: '2000-01-01' };
  let users: { findOne: jest.Mock };
  let preenchimento: { preencher: jest.Mock };
  let controller: PreenchimentoController;

  beforeEach(() => {
    users = { findOne: jest.fn().mockResolvedValue(usuario) };
    preenchimento = { preencher: jest.fn().mockResolvedValue(undefined) };
    controller = new PreenchimentoController(
      users as never,
      preenchimento as never,
    );
  });

  it('carrega o usuário e preenche o pilar', async () => {
    await controller.preencher('numerology', 'user-1');
    expect(users.findOne).toHaveBeenCalledWith('user-1');
    expect(preenchimento.preencher).toHaveBeenCalledWith('numerology', usuario);
  });

  it('pilar desconhecido: 404', async () => {
    await expect(controller.preencher('tarot', 'user-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(preenchimento.preencher).not.toHaveBeenCalled();
  });

  it('só quem edita os pilares (ADMIN)', () => {
    const roles = Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(
        PreenchimentoController.prototype,
        'preencher',
      )!.value as object,
    ) as Roles[];
    expect(roles).toEqual([Roles.ADMIN]);
  });
});
