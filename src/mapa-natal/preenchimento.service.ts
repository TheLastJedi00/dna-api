import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AstrologyService } from '../astrology/astrology.service';
import { HumanDesignService } from '../human-design/human-design.service';
import { NumerologyService } from '../numerology/numerology.service';
import { estaARevisar } from '../common/revisao';
import { CacheService } from '../redis/cache.service';
import type { Efemerides } from './efemerides';
import {
  Pilar,
  PILARES,
  PilaresCalculados,
  preencherPilares,
  UsuarioDoMapa,
} from './preencher';

export const EFEMERIDES = Symbol('EFEMERIDES');

/** O que os três serviços de pilar têm em comum para o preenchimento. */
type ServicoDePilar = Pick<
  HumanDesignService,
  'criarAutomatico' | 'findByUser' | 'recalcular' | 'marcarNascimentoAlterado'
>;

/** Campos do cadastro que entram no cálculo. */
export type CampoDoMapa =
  | 'fullName'
  | 'birthDate'
  | 'birthTime'
  | 'birthPlace'
  | 'birthPlaceIbge';

/** Pilares que dependem de cada campo do cadastro. */
const PILARES_DO_CAMPO: Record<CampoDoMapa, Pilar[]> = {
  fullName: ['numerology'],
  birthDate: ['human-design', 'numerology', 'astrology'],
  birthTime: ['human-design', 'astrology'],
  birthPlace: ['human-design', 'astrology'],
  birthPlaceIbge: ['human-design', 'astrology'],
};

/**
 * Grava os pilares calculados do cadastro (spec 012, Estratégias 5 e 7).
 * Falhas no cadastro vão para o log: o cadastro nunca é desfeito por elas.
 */
@Injectable()
export class PreenchimentoService {
  private readonly logger = new Logger(PreenchimentoService.name);

  constructor(
    private readonly humanDesign: HumanDesignService,
    private readonly numerology: NumerologyService,
    private readonly astrology: AstrologyService,
    @Inject(EFEMERIDES) private readonly efemerides: Efemerides,
    private readonly cache: CacheService,
  ) {}

  /** O `dna-status` (em cache) diz se o pilar existe: invalida ao criar. */
  private async invalidarStatus(userId: string): Promise<void> {
    await this.cache.del(`dna-status:${userId}`);
  }

  protected servico(pilar: Pilar): ServicoDePilar {
    return {
      'human-design': this.humanDesign,
      numerology: this.numerology,
      astrology: this.astrology,
    }[pilar] as unknown as ServicoDePilar;
  }

  protected calcular(usuario: UsuarioDoMapa): PilaresCalculados {
    return preencherPilares(usuario, this.efemerides);
  }

  async preencherNoCadastro(usuario: UsuarioDoMapa): Promise<void> {
    let calculados: PilaresCalculados;
    try {
      calculados = this.calcular(usuario);
    } catch (e) {
      this.logger.error(
        `Preenchimento automático do usuário ${usuario.id} falhou no cálculo: ${(e as Error).message}`,
      );
      return;
    }
    for (const pilar of PILARES) {
      const calculo = calculados[pilar];
      if ('motivo' in calculo) {
        this.logger.warn(
          `Pilar ${pilar} do usuário ${usuario.id} não preenchido: ${calculo.motivo}`,
        );
        continue;
      }
      try {
        await this.servico(pilar).criarAutomatico(
          calculo.dto as never,
          calculo.calculadoCom,
        );
      } catch (e) {
        this.logger.error(
          `Pilar ${pilar} do usuário ${usuario.id} não gravado: ${(e as Error).message}`,
        );
      }
    }
    await this.invalidarStatus(usuario.id).catch(() => undefined);
  }

  /**
   * Preenche um pilar vazio de usuário existente (Estratégia 7, decisão 3):
   * 409 se o pilar existe; 422 com o motivo se não dá para calcular.
   */
  async preencher(pilar: Pilar, usuario: UsuarioDoMapa): Promise<void> {
    const servico = this.servico(pilar);
    if (await servico.findByUser(usuario.id)) {
      throw new ConflictException(
        'O pilar já está preenchido. Edite os dados do pilar.',
      );
    }
    const calculo = this.calcular(usuario)[pilar];
    if ('motivo' in calculo) {
      throw new UnprocessableEntityException(calculo.motivo);
    }
    await servico.criarAutomatico(calculo.dto as never, calculo.calculadoCom);
    await this.invalidarStatus(usuario.id);
  }

  /**
   * Cadastro alterado (decisões de especificação): pilar "A revisar" é
   * recalculado; revisado ou manual não muda e ganha a marca
   * `nascimentoAlterado` para a ficha. Pilar inexistente continua vazio.
   * Falhas vão para o log: a edição do cadastro não é desfeita.
   */
  async recalcular(
    usuario: UsuarioDoMapa,
    alterados: CampoDoMapa[],
  ): Promise<void> {
    const pilares = PILARES.filter((p) =>
      alterados.some((campo) => PILARES_DO_CAMPO[campo].includes(p)),
    );
    if (pilares.length === 0) return;
    try {
      const calculados = this.calcular(usuario);
      for (const pilar of pilares) {
        const servico = this.servico(pilar);
        const atual = await servico.findByUser(usuario.id);
        if (!atual) continue;
        const calculo = calculados[pilar];
        if (estaARevisar(atual) && 'dto' in calculo) {
          await servico.recalcular(
            atual.id,
            calculo.dto as never,
            calculo.calculadoCom,
          );
        } else {
          await servico.marcarNascimentoAlterado(atual.id);
        }
      }
    } catch (e) {
      this.logger.error(
        `Recálculo dos pilares do usuário ${usuario.id} falhou: ${(e as Error).message}`,
      );
    }
  }
}
