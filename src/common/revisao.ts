/**
 * Origem e revisão de um pilar (spec 012, Estratégia 5 e 6). Gravados no
 * documento do pilar, fora do prompt da IA.
 */
export type Origem = 'automatico' | 'manual';
export type Revisao = 'a_revisar' | 'revisado';

export interface CamposDeRevisao {
  /** Ausente nos registros antigos: vale `manual`. */
  origem?: Origem;
  revisao?: Revisao;
  /** Id de quem confirmou ou salvou. */
  revisadoPor?: string;
  /** ISO 8601. */
  revisadoEm?: string;
  /** Versão das regras e da biblioteca, para saber o que recalcular. */
  calculadoCom?: string;
  /**
   * Os dados de nascimento mudaram depois que o pilar foi revisado (ou feito à
   * mão): o pilar não foi recalculado e a ficha avisa. Some ao salvar/confirmar.
   */
  nascimentoAlterado?: boolean;
}

export const origemDe = (pilar: CamposDeRevisao): Origem =>
  pilar.origem ?? 'manual';

export const estaARevisar = (pilar: CamposDeRevisao): boolean =>
  pilar.revisao === 'a_revisar';
