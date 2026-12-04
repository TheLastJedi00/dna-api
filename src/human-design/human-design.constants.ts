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

export type TipoAurico = (typeof TIPOS_AURICOS)[number];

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

// ---------------------------------------------------------------------------
// Spec 012 (Estratégia 9): tabelas do preenchimento automático.
// Cruzes: GatesOfHumanity/crosses.tsv (Apache-2.0, ver NOTICE), traduzidas.
// Canais: free-human-design (MIT), traduzidos. A Analista revisa os nomes
// depois do go live (decisão 11).
// ---------------------------------------------------------------------------

/** Portões de cada quarto, na ordem da roda. */
export const PORTOES_DO_QUARTO: Record<
  (typeof QUARTOS_DE_CRUZ)[number],
  readonly number[]
> = {
  'Quarto 1 - Iniciação': [
    13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24,
  ],
  'Quarto 2 - Civilização': [
    2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33,
  ],
  'Quarto 3 - Dualidade': [
    7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44,
  ],
  'Quarto 4 - Mutação': [
    1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60, 41, 19,
  ],
};

/**
 * Nome da cruz pelo portão do Sol da Personalidade, sem "Cruz" e sem número:
 * `[ângulo direito, justa posição, ângulo esquerdo]`.
 */
export const CRUZES: Record<number, readonly [string, string, string]> = {
  1: ['da Esfinge', 'da Autoexpressão', 'do Desafio'],
  2: ['da Esfinge', 'do Condutor', 'do Desafio'],
  3: ['das Leis', 'da Mutação', 'dos Desejos'],
  4: ['da Explicação', 'da Formulação', 'da Revolução'],
  5: ['da Consciência', 'dos Hábitos', 'da Separação'],
  6: ['do Éden', 'do Conflito', 'do Plano'],
  7: ['da Esfinge', 'da Interação', 'das Máscaras'],
  8: ['do Contágio', 'da Contribuição', 'da Incerteza'],
  9: ['do Planejamento', 'do Foco', 'da Identificação'],
  10: ['do Vaso do Amor', 'do Comportamento', 'da Prevenção'],
  11: ['do Éden', 'das Ideias', 'da Educação'],
  12: ['do Éden', 'da Articulação', 'da Educação'],
  13: ['da Esfinge', 'da Escuta', 'das Máscaras'],
  14: ['do Contágio', 'do Empoderamento', 'da Incerteza'],
  15: ['do Vaso do Amor', 'dos Extremos', 'da Prevenção'],
  16: ['do Planejamento', 'da Experimentação', 'da Identificação'],
  17: ['do Serviço', 'das Opiniões', 'da Reviravolta'],
  18: ['do Serviço', 'da Correção', 'da Reviravolta'],
  19: ['dos Quatro Caminhos', 'da Necessidade', 'do Refinamento'],
  20: ['da Fênix Adormecida', 'do Agora', 'da Dualidade'],
  21: ['da Tensão', 'do Controle', 'do Esforço'],
  22: ['do Governo', 'da Graça', 'da Informação'],
  23: ['da Explicação', 'da Assimilação', 'da Dedicação'],
  24: ['dos Quatro Caminhos', 'da Racionalização', 'da Encarnação'],
  25: ['do Vaso do Amor', 'da Inocência', 'da Cura'],
  26: ['do Governo', 'do Trapaceiro', 'do Confronto'],
  27: ['do Inesperado', 'do Cuidado', 'do Alinhamento'],
  28: ['do Inesperado', 'dos Riscos', 'do Alinhamento'],
  29: ['do Contágio', 'do Compromisso', 'da Diligência'],
  30: ['do Contágio', 'dos Destinos', 'da Diligência'],
  31: ['do Inesperado', 'da Influência', 'do Alfa'],
  32: ['de Maya', 'da Conservação', 'da Limitação'],
  33: ['dos Quatro Caminhos', 'do Retiro', 'do Refinamento'],
  34: ['da Fênix Adormecida', 'do Poder', 'da Dualidade'],
  35: ['da Consciência', 'da Experiência', 'da Separação'],
  36: ['do Éden', 'da Crise', 'do Plano'],
  37: ['do Planejamento', 'das Barganhas', 'da Migração'],
  38: ['da Tensão', 'da Oposição', 'do Individualismo'],
  39: ['da Tensão', 'da Provocação', 'do Individualismo'],
  40: ['do Planejamento', 'da Negação', 'da Migração'],
  41: ['do Inesperado', 'da Fantasia', 'do Alfa'],
  42: ['de Maya', 'da Conclusão', 'da Limitação'],
  43: ['da Explicação', 'do Insight', 'da Dedicação'],
  44: ['dos Quatro Caminhos', 'da Vigilância', 'da Encarnação'],
  45: ['do Governo', 'da Posse', 'do Confronto'],
  46: ['do Vaso do Amor', 'da Serendipidade', 'da Cura'],
  47: ['do Governo', 'da Opressão', 'da Informação'],
  48: ['da Tensão', 'da Profundidade', 'do Esforço'],
  49: ['da Explicação', 'dos Princípios', 'da Revolução'],
  50: ['das Leis', 'dos Valores', 'dos Desejos'],
  51: ['da Penetração', 'do Choque', 'do Clarim'],
  52: ['do Serviço', 'da Quietude', 'das Exigências'],
  53: ['da Penetração', 'dos Começos', 'dos Ciclos'],
  54: ['da Penetração', 'da Ambição', 'dos Ciclos'],
  55: ['da Fênix Adormecida', 'dos Humores', 'do Espírito'],
  56: ['das Leis', 'do Estímulo', 'da Distração'],
  57: ['da Penetração', 'da Intuição', 'do Clarim'],
  58: ['do Serviço', 'da Vitalidade', 'das Exigências'],
  59: ['da Fênix Adormecida', 'da Estratégia', 'do Espírito'],
  60: ['das Leis', 'da Limitação', 'da Distração'],
  61: ['de Maya', 'do Pensamento', 'do Obscurecimento'],
  62: ['de Maya', 'do Detalhe', 'do Obscurecimento'],
  63: ['da Consciência', 'das Dúvidas', 'do Domínio'],
  64: ['da Consciência', 'da Confusão', 'do Domínio'],
};

/** Os 36 canais, com o menor portão primeiro no `id`. */
export const CANAIS: Record<string, string> = {
  '1-8': 'Canal da Inspiração',
  '2-14': 'Canal da Pulsação',
  '3-60': 'Canal da Mutação',
  '4-63': 'Canal da Lógica',
  '5-15': 'Canal do Ritmo',
  '6-59': 'Canal do Acasalamento',
  '7-31': 'Canal do Alfa',
  '9-52': 'Canal da Concentração',
  '10-20': 'Canal do Despertar',
  '10-34': 'Canal da Exploração',
  '10-57': 'Canal da Forma Perfeita',
  '11-56': 'Canal da Curiosidade',
  '12-22': 'Canal da Abertura',
  '13-33': 'Canal do Prodígio',
  '16-48': 'Canal do Comprimento de Onda',
  '17-62': 'Canal da Aceitação',
  '18-58': 'Canal do Julgamento',
  '19-49': 'Canal da Síntese',
  '20-34': 'Canal do Carisma',
  '20-57': 'Canal da Onda Cerebral',
  '21-45': 'Canal do Dinheiro',
  '23-43': 'Canal da Estruturação',
  '24-61': 'Canal da Consciência',
  '25-51': 'Canal da Iniciação',
  '26-44': 'Canal da Entrega',
  '27-50': 'Canal da Preservação',
  '28-38': 'Canal da Luta',
  '29-46': 'Canal da Descoberta',
  '30-41': 'Canal do Reconhecimento',
  '32-54': 'Canal da Transformação',
  '34-57': 'Canal do Poder',
  '35-36': 'Canal da Transitoriedade',
  '37-40': 'Canal da Comunidade',
  '39-55': 'Canal da Emotividade',
  '42-53': 'Canal da Maturação',
  '47-64': 'Canal da Abstração',
};

/**
 * Aura, energia, palavra-chave e estratégia pelo tipo áurico (spec 006), iguais
 * ao `TIPO_AURICO_MAP` do front. Usado no preenchimento automático (spec 012).
 */
export const CARACTERISTICAS_DO_TIPO_AURICO: Record<
  TipoAurico,
  { aura: string; energia: string; palavra_chave: string; estrategia: string }
> = {
  Geradora: {
    aura: 'Aberta e Envolvente',
    energia: 'Gera Energia',
    palavra_chave: 'Construtora',
    estrategia: 'Responder à Vida',
  },
  'Geradora Manifestante': {
    aura: 'Aberta e Envolvente',
    energia: 'Gera Energia',
    palavra_chave: 'Construtora',
    estrategia: 'Responder à Vida',
  },
  Projetora: {
    aura: 'Focalizada e Absorvente',
    energia: 'Não Energético',
    palavra_chave: 'Guia',
    estrategia: 'Aguardar os Convites',
  },
  Manifestadora: {
    aura: 'Fechada e Repelente',
    energia: 'Inicia Energia',
    palavra_chave: 'Guia',
    estrategia: 'Informar Antes de Agir',
  },
  Refletora: {
    aura: 'Que Tira Amostras',
    energia: 'Não Energético',
    palavra_chave: 'Discernidora',
    estrategia: 'Aguardar o Ciclo Lunar',
  },
};
