import { NotFoundException } from '@nestjs/common';
import { HumanDesign } from '../human-design/entities/human-design.model';
import { HumanDesignService } from '../human-design/human-design.service';

function makeRepo() {
  return {
    create: jest.fn().mockResolvedValue(undefined),
    findById: jest.fn(),
    findByUserId: jest.fn(),
    update: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn(),
  };
}

describe('PillarService — revisão (spec 012)', () => {
  let repo: ReturnType<typeof makeRepo>;
  let service: HumanDesignService;

  beforeEach(() => {
    repo = makeRepo();
    service = new HumanDesignService(repo as never);
  });

  it('criarAutomatico grava origem automatico, a revisar e a versão do cálculo', async () => {
    await service.criarAutomatico(
      { userId: 'u1', tipo_aurico: 'Projetora' } as never,
      'regras-012@1',
    );
    const [[gravado]] = repo.create.mock.calls as [[HumanDesign]];
    expect(gravado).toBeInstanceOf(HumanDesign);
    expect(gravado).toMatchObject({
      userId: 'u1',
      tipo_aurico: 'Projetora',
      origem: 'automatico',
      revisao: 'a_revisar',
      calculadoCom: 'regras-012@1',
    });
  });

  it('create (à mão) grava origem manual', async () => {
    await service.create({ userId: 'u1' } as never);
    const [[gravado]] = repo.create.mock.calls as [[HumanDesign]];
    expect(gravado).toMatchObject({ origem: 'manual' });
  });

  describe('revisão: salvar e confirmar gravam quem e quando', () => {
    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date('2026-12-04T15:00:00Z'));
      repo.findById.mockResolvedValue(new HumanDesign({ id: 'hd-1' }));
    });
    afterEach(() => jest.useRealTimers());

    const REVISADO = {
      revisao: 'revisado',
      revisadoPor: 'analista-1',
      revisadoEm: '2026-12-04T15:00:00.000Z',
      nascimentoAlterado: false,
    };

    it('PATCH grava os dados e a revisão', async () => {
      await service.update('hd-1', { perfil: '2/4' }, 'analista-1');
      expect(repo.update).toHaveBeenCalledWith('hd-1', {
        perfil: '2/4',
        ...REVISADO,
      });
    });

    it('confirmar sem alterar grava só a revisão', async () => {
      await service.confirmar('hd-1', 'analista-1');
      expect(repo.update).toHaveBeenCalledWith('hd-1', REVISADO);
    });

    it('confirmar pilar inexistente: 404', async () => {
      repo.findById.mockResolvedValue(null);
      await expect(service.confirmar('x', 'analista-1')).rejects.toThrow(
        NotFoundException,
      );
      expect(repo.update).not.toHaveBeenCalled();
    });
  });

  it('recalcular troca o conteúdo e a versão, mantendo o id', async () => {
    await service.recalcular('hd-1', { perfil: '2/5' } as never, 'v2');
    expect(repo.update).toHaveBeenCalledWith('hd-1', {
      perfil: '2/5',
      calculadoCom: 'v2',
    });
  });

  it('marcarNascimentoAlterado só liga a marca', async () => {
    await service.marcarNascimentoAlterado('hd-1');
    expect(repo.update).toHaveBeenCalledWith('hd-1', {
      nascimentoAlterado: true,
    });
  });
});
