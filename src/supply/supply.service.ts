import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GeminiProvider } from './gemini/gemini.provider';
import { UsersService } from '../users/users.service';
import { HumanDesignService } from '../human-design/human-design.service';
import { PromptsService } from '../prompts/prompts.service';
import {
  HumanDesignModuleType,
  Supply,
  validAstrologyModules,
  validHumanDesignModules,
  validNumerologyModules,
  validPerfectPlainModules,
} from './entities/supply.entity';
import { SupplyRepository } from './supply.repository';
import { NumerologyService } from '../numerology/numerology.service';
import { AstrologyService } from '../astrology/astrology.service';
import { CacheService } from '../redis/cache.service';
import { estaARevisar, Revisao } from '../common/revisao';
import { mapComLimite } from '../common/concorrencia';

const SUPPLY_CACHE_TTL = 60 * 60; // 1h
/** Chamadas ao Gemini em paralelo ao gerar um pilar inteiro. */
const GERACAO_SIMULTANEA = 5;

/** Módulos de cada pilar, na ordem em que a análise é gerada e exibida. */
const MODULOS_POR_PILAR: Record<string, readonly string[]> = {
  'human-design': validHumanDesignModules,
  numerology: validNumerologyModules,
  astrology: validAstrologyModules,
  'perfect-plain': validPerfectPlainModules,
};

/** Módulo como sai para a gestão: + nome de quem editou (transiente). */
export type SupplyGestaoView = Supply & { editadoPorNome: string | null };

/** Quem pede, como sai do token (`@Ownership`). */
export interface Requester {
  id: string;
  roles: string[];
}

@Injectable()
export class SupplyService {
  constructor(
    private readonly gemini: GeminiProvider,
    private readonly humanDesignService: HumanDesignService,
    private readonly numerologyService: NumerologyService,
    private readonly users: UsersService,
    private readonly prompts: PromptsService,
    private readonly supplyRepository: SupplyRepository,
    private readonly astrologyService: AstrologyService,
    private readonly cache: CacheService,
  ) {}

  private supplyCacheKey(pillar: string, module: string, userId: string) {
    return `supply:${pillar}:${module}:${userId}`;
  }

  supplyIdGenerator(userId: string, pillar: string, module: string) {
    return `${userId}-${pillar}-${module}`;
  }

  /**
   * Monta o texto dos dados do(s) pilar(es) para o Gemini. Para os 3 pilares,
   * usa o próprio dado; para `perfect-plain`, combina os 3 (reaproveitamento).
   */
  private async buildDnaPrompt(id: string, pillar: string): Promise<string> {
    const pilares = await this.pilaresDoPrompt(id, pillar);
    // Spec 012: pilar preenchido automaticamente precisa ser revisado antes.
    if (pilares.some(estaARevisar)) {
      throw new ConflictException(
        'Confirme os dados do pilar antes de gerar a análise',
      );
    }
    return pilares.map((p) => p.toPrompt()).join('\n');
  }

  private async pilaresDoPrompt(
    id: string,
    pillar: string,
  ): Promise<{ toPrompt(): string; revisao?: Revisao }[]> {
    if (pillar === 'perfect-plain') {
      try {
        return await Promise.all([
          this.humanDesignService.findOneByUser(id),
          this.numerologyService.findOneByUser(id),
          this.astrologyService.findOneByUser(id),
        ]);
      } catch {
        throw new ConflictException(
          'Gere os dados dos 3 pilares (Desenho Humano, Numerologia e Astrologia) antes de criar o Plano Perfeito.',
        );
      }
    }
    if (pillar === 'human-design') {
      return [await this.humanDesignService.findOneByUser(id)];
    }
    if (pillar === 'numerology') {
      return [await this.numerologyService.findOneByUser(id)];
    }
    if (pillar === 'astrology') {
      return [await this.astrologyService.findOneByUser(id)];
    }
    throw new ConflictException(`Pilar "${pillar}" inválido.`);
  }

  /**
   * Gera o módulo com a IA **só se ainda não existe**: o existente volta
   * intacto, inclusive com edições manuais da gestão (spec 013).
   *
   * Regra da spec 013 (decisão 2) para uma futura regeração: o id é
   * determinístico e `create` usa `set()`, então regerar sobrescreveria o
   * documento inteiro. Um módulo com `editadoEm` só pode ser regerado com um
   * `confirmarSubstituicao: true` explícito, depois de a tela avisar "Isso
   * substitui as edições manuais".
   */
  async createModuleByUserIdAndPillar(
    id: string,
    pillar: string,
    module: string,
  ) {
    const existingSupply = await this.supplyRepository.findById(
      this.supplyIdGenerator(id, pillar, module),
    );
    if (existingSupply) {
      return existingSupply;
    }
    const user = await this.users.findOne(id);
    const dnaPrompt = await this.buildDnaPrompt(id, pillar);
    const mainPrompt = await this.prompts.findByPillar('main');
    const prompt = await this.prompts.findByPillarAndModule(pillar, module);
    const topics = await this.gemini.generateTopics(
      `${mainPrompt[0].prompt}\n${prompt.prompt}\n${dnaPrompt}\n${user.toUserDataPrompt()}`,
    );
    const supply = new Supply(pillar, module, user.id, topics);
    const created = await this.supplyRepository.create(supply);
    // Invalida cache de leitura desse módulo (foi (re)gerado).
    await this.cache.del(this.supplyCacheKey(pillar, module, id));
    return created;
  }

  /**
   * Gera o pilar inteiro. Os módulos vão ao Gemini em paralelo (até
   * `GERACAO_SIMULTANEA` por vez): um a um, os 23 de numerologia passavam dos
   * 300s da função na Vercel. Módulos já gerados são pulados, então uma nova
   * tentativa continua de onde parou.
   */
  async createFullPillarByUserId(userId: string, pillar: string) {
    const modules = MODULOS_POR_PILAR[pillar];
    if (!modules) {
      throw new BadRequestException(`Pilar inválido: ${pillar}`);
    }
    return mapComLimite(modules, GERACAO_SIMULTANEA, (m) =>
      this.createModuleByUserIdAndPillar(userId, pillar, m),
    );
  }

  async checkSupplyByUserIdAndPillar(userId: string, pillar: string) {
    const supplies = await this.supplyRepository.findByUserAndPillar(
      userId,
      pillar,
    );
    if (!supplies) {
      return false;
    }
    const expectedModules = MODULOS_POR_PILAR[pillar];
    return expectedModules.every((e) => supplies.some((s) => s.module === e));
  }

  async findHumanDesignModuleByUserId(
    userId: string,
    module: HumanDesignModuleType,
  ) {
    return this.readModule(userId, 'human-design', module);
  }

  async findNumerologyModuleByUserId(userId: string, module: string) {
    return this.readModule(userId, 'numerology', module);
  }

  async findAstrologyModuleByUserId(userId: string, module: string) {
    return this.readModule(userId, 'astrology', module);
  }

  async findPerfectPlainByUserId(userId: string) {
    return this.readModule(userId, 'perfect-plain', 'perfect-plain');
  }

  /**
   * Spec 013: todos os módulos gerados de um pilar, para a tela da gestão.
   * Posse validada por `UsersService.findOne` (ADMIN vê todos; Manager e
   * Analista só os usuários que cadastraram). Sem cache: a gestão edita e
   * precisa ler o estado atual.
   */
  async listarDaGestao(
    userId: string,
    pillar: string,
    requester: Requester,
  ): Promise<SupplyGestaoView[]> {
    const modulos = this.modulosDoPilar(pillar);
    await this.users.findOne(userId, requester);
    const supplies =
      (await this.supplyRepository.findByUserAndPillar(userId, pillar)) ?? [];
    const ordenados = [...supplies].sort(
      (a, b) => modulos.indexOf(a.module) - modulos.indexOf(b.module),
    );
    return this.comNomeDeQuemEditou(ordenados);
  }

  /**
   * Spec 013: a gestão corrige **um** tópico de um módulo já gerado (título e
   * itens). Posse validada como na leitura; grava quem editou e quando.
   */
  async editarTopico(
    userId: string,
    pillar: string,
    module: string,
    indice: number,
    topico: { title: string; items: string[] },
    requester: Requester,
  ): Promise<SupplyGestaoView> {
    if (!this.modulosDoPilar(pillar).includes(module)) {
      throw new ConflictException(
        `Módulo "${module}" inválido para o pilar "${pillar}".`,
      );
    }
    await this.users.findOne(userId, requester);
    const editado = await this.supplyRepository.atualizar(
      this.supplyIdGenerator(userId, pillar, module),
      (supply) =>
        supply.editarTopico(
          indice,
          topico,
          requester.id,
          new Date().toISOString(),
        ),
    );
    if (!editado) {
      throw new NotFoundException(
        'Nenhum material encontrado com essas informações',
      );
    }
    // A página da usuária lê com cache (readModule): sem isso, ela veria o
    // texto antigo por até 1h.
    await this.cache.del(this.supplyCacheKey(pillar, module, userId));
    const [view] = await this.comNomeDeQuemEditou([editado]);
    return view;
  }

  private async comNomeDeQuemEditou(
    supplies: Supply[],
  ): Promise<SupplyGestaoView[]> {
    const ids = supplies
      .map((s) => s.editadoPor)
      .filter((id): id is string => Boolean(id));
    const nomes = ids.length
      ? await this.users.nomesPorId(ids)
      : new Map<string, string>();
    return supplies.map((s) =>
      Object.assign(s, {
        editadoPorNome: s.editadoPor ? (nomes.get(s.editadoPor) ?? null) : null,
      }),
    );
  }

  private modulosDoPilar(pillar: string): readonly string[] {
    const modulos = MODULOS_POR_PILAR[pillar];
    if (!modulos) {
      throw new ConflictException(`Pilar "${pillar}" inválido.`);
    }
    return modulos;
  }

  private readModule(userId: string, pillar: string, module: string) {
    return this.cache.getOrSet(
      this.supplyCacheKey(pillar, module, userId),
      SUPPLY_CACHE_TTL,
      async () => {
        const supply = await this.supplyRepository.findById(
          `${userId}-${pillar}-${module}`,
        );
        if (!supply) {
          throw new NotFoundException(
            'Nenhum material encontrado com essas informações',
          );
        }
        return supply;
      },
    );
  }
}
