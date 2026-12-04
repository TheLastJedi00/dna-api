import { Inject, Injectable, Logger } from '@nestjs/common';
import { AstrologyService } from '../astrology/astrology.service';
import { HumanDesignService } from '../human-design/human-design.service';
import { NumerologyService } from '../numerology/numerology.service';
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
  'criarAutomatico' | 'findByUser'
>;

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
  ) {}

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
  }
}
