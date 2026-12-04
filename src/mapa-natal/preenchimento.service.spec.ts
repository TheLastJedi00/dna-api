import {
  ConflictException,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EfemeridesFreeHumanDesign } from './efemerides-free-human-design';
import { MENSAGEM_SEM_CIDADE } from './preencher';
import { PreenchimentoService } from './preenchimento.service';

function makePilar() {
  return {
    criarAutomatico: jest.fn().mockResolvedValue(undefined),
    findByUser: jest.fn().mockResolvedValue(null),
    recalcular: jest.fn().mockResolvedValue(undefined),
    marcarNascimentoAlterado: jest.fn().mockResolvedValue(undefined),
  };
}

const USUARIO = {
  id: 'user-1',
  fullName: 'Bárbara Farias da Cruz',
  birthDate: '2000-08-12',
  birthTime: '18:25',
  birthPlace: 'Belém-PA',
};

describe('PreenchimentoService', () => {
  let hd: ReturnType<typeof makePilar>;
  let num: ReturnType<typeof makePilar>;
  let astro: ReturnType<typeof makePilar>;
  let service: PreenchimentoService;
  let cache: { del: jest.Mock };
  let warn: jest.SpyInstance;
  let error: jest.SpyInstance;

  beforeEach(() => {
    hd = makePilar();
    num = makePilar();
    astro = makePilar();
    cache = { del: jest.fn().mockResolvedValue(undefined) };
    service = new PreenchimentoService(
      hd as never,
      num as never,
      astro as never,
      new EfemeridesFreeHumanDesign(),
      cache as never,
    );
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    error = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => jest.restoreAllMocks());

  describe('preencherNoCadastro', () => {
    it('grava os três pilares como automáticos', async () => {
      await service.preencherNoCadastro(USUARIO);
      expect(hd.criarAutomatico).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1', perfil: '2/4' }),
        expect.stringContaining('regras-012'),
      );
      expect(num.criarAutomatico).toHaveBeenCalledTimes(1);
      expect(astro.criarAutomatico).toHaveBeenCalledTimes(1);
      expect(cache.del).toHaveBeenCalledWith('dna-status:user-1');
    });

    it('sem município: grava só a Numerologia e registra o motivo no log', async () => {
      await service.preencherNoCadastro({
        ...USUARIO,
        birthPlace: 'Atlântida',
      });
      expect(num.criarAutomatico).toHaveBeenCalledTimes(1);
      expect(hd.criarAutomatico).not.toHaveBeenCalled();
      expect(astro.criarAutomatico).not.toHaveBeenCalled();
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining(MENSAGEM_SEM_CIDADE),
      );
    });

    it('falha ao gravar um pilar: vai para o log e não interrompe os outros', async () => {
      hd.criarAutomatico.mockRejectedValue(new Error('firestore fora'));
      await expect(
        service.preencherNoCadastro(USUARIO),
      ).resolves.toBeUndefined();
      expect(num.criarAutomatico).toHaveBeenCalled();
      expect(astro.criarAutomatico).toHaveBeenCalled();
      expect(error).toHaveBeenCalled();
    });

    it('erro no cálculo (data inválida): vai para o log e não lança', async () => {
      await expect(
        service.preencherNoCadastro({ ...USUARIO, birthDate: 'xx' }),
      ).resolves.toBeUndefined();
    });
  });

  describe('preencher (pilar vazio de usuário existente)', () => {
    it('grava o pilar automático quando não existe', async () => {
      await service.preencher('astrology', USUARIO);
      expect(astro.criarAutomatico).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'user-1' }),
        expect.stringContaining('regras-012'),
      );
      expect(hd.criarAutomatico).not.toHaveBeenCalled();
      expect(cache.del).toHaveBeenCalledWith('dna-status:user-1');
    });

    it('409 se o pilar já existe', async () => {
      hd.findByUser.mockResolvedValue({ id: 'hd-1' });
      await expect(service.preencher('human-design', USUARIO)).rejects.toThrow(
        ConflictException,
      );
      expect(hd.criarAutomatico).not.toHaveBeenCalled();
    });

    it('422 com a mensagem da cidade se não há município', async () => {
      const r = service.preencher('human-design', {
        ...USUARIO,
        birthPlace: 'Atlântida',
      });
      await expect(r).rejects.toThrow(UnprocessableEntityException);
      await expect(r).rejects.toThrow(MENSAGEM_SEM_CIDADE);
    });
  });

  describe('recalcular (dados de nascimento alterados)', () => {
    const aRevisar = { id: 'p', revisao: 'a_revisar' };
    const revisado = { id: 'p', revisao: 'revisado' };
    const manual = { id: 'p' };

    it('hora mudou: Desenho Humano e Astrologia a revisar são recalculados; Numerologia não muda', async () => {
      hd.findByUser.mockResolvedValue(aRevisar);
      astro.findByUser.mockResolvedValue(aRevisar);
      num.findByUser.mockResolvedValue(aRevisar);
      await service.recalcular(USUARIO, ['birthTime']);
      expect(hd.recalcular).toHaveBeenCalledWith(
        'p',
        expect.objectContaining({ userId: 'user-1' }),
        expect.stringContaining('regras-012'),
      );
      expect(astro.recalcular).toHaveBeenCalled();
      expect(num.recalcular).not.toHaveBeenCalled();
      expect(num.findByUser).not.toHaveBeenCalled();
    });

    it('data mudou: os três; revisado e manual ganham a marca e não mudam', async () => {
      hd.findByUser.mockResolvedValue(revisado);
      num.findByUser.mockResolvedValue(manual);
      astro.findByUser.mockResolvedValue(aRevisar);
      await service.recalcular(USUARIO, ['birthDate']);
      expect(hd.recalcular).not.toHaveBeenCalled();
      expect(hd.marcarNascimentoAlterado).toHaveBeenCalledWith('p');
      expect(num.marcarNascimentoAlterado).toHaveBeenCalledWith('p');
      expect(astro.recalcular).toHaveBeenCalled();
      expect(astro.marcarNascimentoAlterado).not.toHaveBeenCalled();
    });

    it('nome mudou: só a Numerologia', async () => {
      num.findByUser.mockResolvedValue(aRevisar);
      await service.recalcular(USUARIO, ['fullName']);
      expect(num.recalcular).toHaveBeenCalled();
      expect(hd.findByUser).not.toHaveBeenCalled();
      expect(astro.findByUser).not.toHaveBeenCalled();
    });

    it('pilar inexistente não é criado', async () => {
      await service.recalcular(USUARIO, ['birthDate']);
      expect(hd.criarAutomatico).not.toHaveBeenCalled();
      expect(hd.recalcular).not.toHaveBeenCalled();
    });

    it('a revisar sem como calcular (cidade nova fora da lista): marca, não apaga', async () => {
      hd.findByUser.mockResolvedValue(aRevisar);
      await service.recalcular({ ...USUARIO, birthPlace: 'Atlântida' }, [
        'birthPlace',
      ]);
      expect(hd.recalcular).not.toHaveBeenCalled();
      expect(hd.marcarNascimentoAlterado).toHaveBeenCalledWith('p');
    });

    it('falha não lança (vai para o log)', async () => {
      hd.findByUser.mockRejectedValue(new Error('firestore fora'));
      await expect(
        service.recalcular(USUARIO, ['birthTime']),
      ).resolves.toBeUndefined();
      expect(error).toHaveBeenCalled();
    });
  });
});
