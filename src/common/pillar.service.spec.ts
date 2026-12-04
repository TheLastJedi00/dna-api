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
});
