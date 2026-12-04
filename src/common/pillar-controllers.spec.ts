import { AstrologyController } from '../astrology/astrology.controller';
import { ROLES_KEY } from '../decorators/role.decorator';
import { Roles } from '../enums/role.enum';
import { HumanDesignController } from '../human-design/human-design.controller';
import { NumerologyController } from '../numerology/numerology.controller';

/** Spec 012: confirmar e salvar repassam quem revisou; só ADMIN (Estratégia 8). */
describe.each([
  ['human-design', HumanDesignController],
  ['numerology', NumerologyController],
  ['astrology', AstrologyController],
])('%s controller — revisão', (_, Controller) => {
  const service = {
    confirmar: jest.fn().mockResolvedValue(undefined),
    update: jest.fn().mockResolvedValue(undefined),
  };
  const controller = new Controller(service as never);
  const roles = (metodo: 'confirmar' | 'update') =>
    Reflect.getMetadata(
      ROLES_KEY,
      Object.getOwnPropertyDescriptor(Controller.prototype, metodo)!
        .value as object,
    ) as Roles[];

  it('confirmar repassa o id do pilar e quem revisou', async () => {
    await controller.confirmar('p-1', 'analista-1');
    expect(service.confirmar).toHaveBeenCalledWith('p-1', 'analista-1');
    expect(roles('confirmar')).toEqual([Roles.ADMIN]);
  });

  it('PATCH repassa quem revisou', async () => {
    await controller.update('p-1', {}, 'analista-1');
    expect(service.update).toHaveBeenCalledWith('p-1', {}, 'analista-1');
    expect(roles('update')).toEqual([Roles.ADMIN]);
  });
});
