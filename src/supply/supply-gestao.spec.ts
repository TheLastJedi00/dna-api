import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { SupplyService } from './supply.service';
import { Supply } from './entities/supply.entity';

/**
 * Spec 013: leitura (e edição) da análise pela gestão — Manager, Analista e
 * ADMIN, sempre com a posse (`createdBy`) validada por UsersService.findOne.
 */
const requester = { id: 'analista-1', roles: ['ANALYST'] };

function supply(pillar: string, module: string, extra: Partial<Supply> = {}) {
  const s = new Supply(pillar, module, 'u1', [
    { title: `T ${module}`, items: ['a', 'b'] },
  ]);
  return Object.assign(s, extra);
}

describe('SupplyService — gestão da análise', () => {
  let service: SupplyService;
  let users: { findOne: jest.Mock; nomesPorId: jest.Mock };
  let repo: {
    findById: jest.Mock;
    create: jest.Mock;
    findByUserAndPillar: jest.Mock;
    atualizar: jest.Mock;
  };
  let cache: { del: jest.Mock; getOrSet: jest.Mock };
  let gemini: { generateTopics: jest.Mock };

  beforeEach(() => {
    users = {
      findOne: jest.fn().mockResolvedValue({ id: 'u1' }),
      nomesPorId: jest.fn().mockResolvedValue(new Map()),
    };
    repo = {
      findById: jest.fn().mockResolvedValue(null),
      create: jest.fn(),
      findByUserAndPillar: jest.fn().mockResolvedValue(null),
      atualizar: jest.fn(),
    };
    cache = { del: jest.fn(), getOrSet: jest.fn() };
    gemini = { generateTopics: jest.fn() };
    service = new SupplyService(
      gemini as any,
      {} as any,
      {} as any,
      users as any,
      {} as any,
      repo as any,
      {} as any,
      cache as any,
    );
  });

  describe('listarDaGestao', () => {
    it('valida a posse com o requester antes de ler', async () => {
      users.findOne.mockRejectedValue(new ForbiddenException());
      await expect(
        service.listarDaGestao('u1', 'astrology', requester),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(users.findOne).toHaveBeenCalledWith('u1', requester);
      expect(repo.findByUserAndPillar).not.toHaveBeenCalled();
    });

    it('usuário inexistente → 404', async () => {
      users.findOne.mockRejectedValue(new NotFoundException());
      await expect(
        service.listarDaGestao('x', 'astrology', requester),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('pilar inválido → 409, sem consultar a posse', async () => {
      await expect(
        service.listarDaGestao('u1', 'tarot', requester),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(users.findOne).not.toHaveBeenCalled();
    });

    it('sem análise gerada → []', async () => {
      await expect(
        service.listarDaGestao('u1', 'numerology', requester),
      ).resolves.toEqual([]);
    });

    it('devolve os módulos na ordem do pilar', async () => {
      repo.findByUserAndPillar.mockResolvedValue([
        supply('astrology', 'conclusao'),
        supply('astrology', 'lua'),
        supply('astrology', 'sol'),
      ]);
      const lista = await service.listarDaGestao('u1', 'astrology', requester);
      expect(lista.map((s) => s.module)).toEqual(['sol', 'lua', 'conclusao']);
      expect(repo.findByUserAndPillar).toHaveBeenCalledWith('u1', 'astrology');
    });

    it('traz o nome de quem editou (editadoPorNome), resolvido em lote', async () => {
      repo.findByUserAndPillar.mockResolvedValue([
        supply('astrology', 'sol', {
          editadoPor: 'analista-1',
          editadoEm: '2026-12-08T12:00:00.000Z',
        }),
        supply('astrology', 'lua'),
      ]);
      users.nomesPorId.mockResolvedValue(new Map([['analista-1', 'Bia']]));

      const lista = await service.listarDaGestao('u1', 'astrology', requester);

      expect(users.nomesPorId).toHaveBeenCalledWith(['analista-1']);
      expect(lista[0]).toMatchObject({
        module: 'sol',
        editadoPor: 'analista-1',
        editadoPorNome: 'Bia',
      });
      expect(lista[1].editadoPorNome).toBeNull();
    });

    it('aceita o Plano Perfeito', async () => {
      repo.findByUserAndPillar.mockResolvedValue([
        supply('perfect-plain', 'perfect-plain'),
      ]);
      const lista = await service.listarDaGestao(
        'u1',
        'perfect-plain',
        requester,
      );
      expect(lista).toHaveLength(1);
    });
  });

  describe('editarTopico', () => {
    const topico = { title: 'Novo', items: ['x'] };
    const agora = new Date('2026-12-08T12:00:00.000Z');

    beforeEach(() => {
      jest.useFakeTimers({ now: agora });
      repo.atualizar = jest
        .fn()
        .mockImplementation((_id: string, alterar: (s: Supply) => void) => {
          const s = supply('astrology', 'sol');
          alterar(s);
          return Promise.resolve(s);
        });
    });
    afterEach(() => jest.useRealTimers());

    it('valida a posse, troca o tópico e devolve o módulo com o nome de quem editou', async () => {
      users.nomesPorId.mockResolvedValue(new Map([['analista-1', 'Bia']]));

      const res = await service.editarTopico(
        'u1',
        'astrology',
        'sol',
        0,
        topico,
        requester,
      );

      expect(users.findOne).toHaveBeenCalledWith('u1', requester);
      expect(repo.atualizar).toHaveBeenCalledWith(
        'u1-astrology-sol',
        expect.any(Function),
      );
      expect(res.topics[0]).toEqual(topico);
      expect(res).toMatchObject({
        editadoPor: 'analista-1',
        editadoEm: agora.toISOString(),
        editadoPorNome: 'Bia',
      });
    });

    it('invalida o cache da leitura da usuária (texto novo na hora)', async () => {
      await service.editarTopico(
        'u1',
        'astrology',
        'sol',
        0,
        topico,
        requester,
      );
      expect(cache.del).toHaveBeenCalledWith('supply:astrology:sol:u1');
    });

    it('falha ao gravar não mexe no cache', async () => {
      repo.atualizar.mockResolvedValue(null);
      await expect(
        service.editarTopico('u1', 'astrology', 'sol', 0, topico, requester),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(cache.del).not.toHaveBeenCalled();
    });

    it('sem posse → 403, sem gravar', async () => {
      users.findOne.mockRejectedValue(new ForbiddenException());
      await expect(
        service.editarTopico('u1', 'astrology', 'sol', 0, topico, requester),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(repo.atualizar).not.toHaveBeenCalled();
    });

    it('módulo não gerado → 404', async () => {
      repo.atualizar.mockResolvedValue(null);
      await expect(
        service.editarTopico('u1', 'astrology', 'sol', 0, topico, requester),
      ).rejects.toBeInstanceOf(NotFoundException);
    });

    it('módulo que não é do pilar → 409, sem gravar', async () => {
      await expect(
        service.editarTopico(
          'u1',
          'astrology',
          'motivacao',
          0,
          topico,
          requester,
        ),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(repo.atualizar).not.toHaveBeenCalled();
    });

    it('índice fora da lista → 404', async () => {
      await expect(
        service.editarTopico('u1', 'astrology', 'sol', 5, topico, requester),
      ).rejects.toThrow('Tópico não encontrado.');
    });
  });

  // Decisão 2 / achado C1: gerar de novo não pode apagar uma edição manual.
  describe('POST de módulo já editado', () => {
    it('devolve o existente sem chamar a IA nem gravar', async () => {
      const editado = supply('astrology', 'sol', {
        editadoPor: 'analista-1',
        editadoEm: '2026-12-08T12:00:00.000Z',
      });
      repo.findById.mockResolvedValue(editado);

      const res = await service.createModuleByUserIdAndPillar(
        'u1',
        'astrology',
        'sol',
      );

      expect(res).toBe(editado);
      expect(gemini.generateTopics).not.toHaveBeenCalled();
      expect(repo.create).not.toHaveBeenCalled();
      expect(res.editadoEm).toBe('2026-12-08T12:00:00.000Z');
    });
  });
});
