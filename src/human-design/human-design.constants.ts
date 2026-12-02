export const TIPOS_AURICOS = [
  'Geradora',
  'Geradora Manifestante',
  'Projetora',
  'Manifestadora',
  'Refletora',
] as const;

export const QUARTOS_DE_CRUZ = [
  'Quarto 1 - Iniciação',
  'Quarto 2 - Civilização',
  'Quarto 3 - Dualidade',
  'Quarto 4 - Mutação',
] as const;

export const ANGULOS = [
  'Ângulo Direito',
  'Ângulo Esquerdo',
  'Justa Posição',
] as const;

export const GRUPOS_DE_DESTINO = [
  'Pessoal',
  'Transpessoal',
  'Justa Posição',
] as const;

// ---------------------------------------------------------------------------
// Spec 011: listas fechadas no formulário e no `@IsIn`. O script de
// repopulação (scripts/migrate-pillars-011.ts) normaliza os registros antigos
// para estes mesmos valores.
// ---------------------------------------------------------------------------

export const AUTORIDADES = [
  'Emocional',
  'Sacral',
  'Esplênica',
  'Ego',
  'Autoprojetada',
  'Mental',
  'Lunar',
] as const;

export const PERFIS = [
  '1/3',
  '1/4',
  '2/4',
  '2/5',
  '3/5',
  '3/6',
  '4/6',
  '4/1',
  '5/1',
  '5/2',
  '6/2',
  '6/3',
] as const;

/** Os 9 centros, na ordem em que a grade do formulário os mostra. */
export const CENTROS = [
  'Cabeça',
  'Ajna',
  'Garganta',
  'G',
  'Coração',
  'Sacral',
  'Plexo Solar',
  'Baço',
  'Raiz',
] as const;

export const ASSINATURAS = [
  'Satisfação',
  'Sucesso',
  'Paz',
  'Surpresa',
] as const;

export const TEMAS_DO_NAO_SER = [
  'Frustração',
  'Amargura',
  'Raiva',
  'Decepção',
] as const;

type TipoAurico = (typeof TIPOS_AURICOS)[number];

/**
 * Assinatura e tema do não-ser derivados do tipo áurico (decisão 6). Geradora
 * Manifestante repete a Geradora, como já acontece com aura/energia (spec 006).
 */
export const DERIVADOS_DO_TIPO_AURICO: Record<
  TipoAurico,
  {
    assinatura: (typeof ASSINATURAS)[number];
    tema_do_nao_ser: (typeof TEMAS_DO_NAO_SER)[number];
  }
> = {
  Geradora: { assinatura: 'Satisfação', tema_do_nao_ser: 'Frustração' },
  'Geradora Manifestante': {
    assinatura: 'Satisfação',
    tema_do_nao_ser: 'Frustração',
  },
  Projetora: { assinatura: 'Sucesso', tema_do_nao_ser: 'Amargura' },
  Manifestadora: { assinatura: 'Paz', tema_do_nao_ser: 'Raiva' },
  Refletora: { assinatura: 'Surpresa', tema_do_nao_ser: 'Decepção' },
};
