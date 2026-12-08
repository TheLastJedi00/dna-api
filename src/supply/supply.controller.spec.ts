import { ROLES_KEY } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { SupplyController } from './supply.controller';

/** Spec 013: rotas da gestão da análise (leitura e edição por tópico). */
describe('SupplyController — gestão', () => {
  const service = {
    listarDaGestao: jest.fn().mockResolvedValue([]),
    editarTopico: jest.fn().mockResolvedValue({}),
  };
  const controller = new SupplyController(service as never);
  const roles = (metodo: keyof SupplyController) =>
    Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(SupplyController.prototype, metodo)!
        .value as object,
    ) as Roles[];

  it('GET gestao repassa usuário, pilar e quem pede', async () => {
    await controller.listarDaGestao('u1', 'astrology', 'a-1', ['ANALYST']);
    expect(service.listarDaGestao).toHaveBeenCalledWith('u1', 'astrology', {
      id: 'a-1',
      roles: ['ANALYST'],
    });
  });

  it('GET gestao: ADMIN, MANAGER e ANALYST (USER fica de fora)', () => {
    expect(roles('listarDaGestao')).toEqual([
      Roles.ADMIN,
      Roles.MANAGER,
      Roles.ANALYST,
    ]);
  });

  it('PATCH tópico repassa módulo, índice, corpo e quem pede', async () => {
    const corpo = { title: 'T', items: ['a'] };
    await controller.editarTopico(
      'u1',
      'numerology',
      'missao',
      2,
      corpo,
      'm-1',
      ['MANAGER'],
    );
    expect(service.editarTopico).toHaveBeenCalledWith(
      'u1',
      'numerology',
      'missao',
      2,
      corpo,
      { id: 'm-1', roles: ['MANAGER'] },
    );
  });

  it('PATCH tópico: ADMIN, MANAGER e ANALYST', () => {
    expect(roles('editarTopico')).toEqual([
      Roles.ADMIN,
      Roles.MANAGER,
      Roles.ANALYST,
    ]);
  });
});
