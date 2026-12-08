import { HttpException, HttpStatus, NotFoundException } from '@nestjs/common';

export const validHumanDesignModules = [
  'tipo-aurico',
  'autoridade',
  'perfil',
  'centros-definidos',
  'centros-indefinidos',
  'centros-abertos',
  'canais',
  'portao-personalidade-sol',
  'portao-personalidade-terra',
  'portao-personalidade-lua',
  'portao-desenho-sol',
  'portao-desenho-terra',
  'portao-desenho-lua',
  'encarnacao',
];

export const validNumerologyModules = [
  'motivacao',
  'impressao',
  'expressao',
  'destino',
  'missao',
  'numero-natalicio',
  'numero-psiquico',
  'talento-oculto',
  'ciclos-de-vida-1-formativo',
  'ciclos-de-vida-2-produtivo',
  'ciclos-de-vida-3-colheita',
  'desafios-de-vida-primeiro',
  'desafios-de-vida-segundo',
  'desafios-de-vida-principal',
  'momentos-desafios-primeiro-decisivo',
  'momentos-desafios-segundo-decisivo',
  'momentos-desafios-terceiro-decisivo',
  'momentos-desafios-quarto-decisivo',
  'ano-pessoal-atual',
  'ano-pessoal-proximo',
  'tendencias-ocultas',
  'resposta-subconsciente',
  'conclusao',
];

export const validAstrologyModules = [
  'sol',
  'ascendente',
  'lua',
  'meio-ceu',
  'casa-dinheiro',
  'casa-comunicacao',
  'elemento-fogo',
  'elemento-terra',
  'elemento-ar',
  'elemento-agua',
  'conclusao',
];

// Plano Perfeito: pilar de módulo único que reaproveita os 3 pilares.
// O slug do módulo casa com o cadastrado na coleção `prompts` (perfect-plain).
export const validPerfectPlainModules = ['perfect-plain'];

export type NumerologyModuleType =
  | 'motivacao'
  | 'impressao'
  | 'expressao'
  | 'destino'
  | 'missao'
  | 'numero-natalicio'
  | 'numero-psiquico'
  | 'talento-oculto'
  | 'ciclos-de-vida-1-formativo'
  | 'ciclos-de-vida-2-produtivo'
  | 'ciclos-de-vida-3-colheita'
  | 'desafios-de-vida-primeiro'
  | 'desafios-de-vida-segundo'
  | 'desafios-de-vida-principal'
  | 'momentos-desafios-primeiro-decisivo'
  | 'momentos-desafios-segundo-decisivo'
  | 'momentos-desafios-terceiro-decisivo'
  | 'momentos-desafios-quarto-decisivo'
  | 'ano-pessoal-atual'
  | 'ano-pessoal-proximo'
  | 'tendencias-ocultas'
  | 'resposta-subconsciente'
  | 'conclusao';

export type HumanDesignModuleType =
  | 'tipo-aurico'
  | 'autoridade'
  | 'perfil'
  | 'centros-definidos'
  | 'centros-indefinidos'
  | 'centros-abertos'
  | 'canais'
  | 'portao-personalidade-sol'
  | 'portao-personalidade-terra'
  | 'portao-personalidade-lua'
  | 'portao-desenho-sol'
  | 'portao-desenho-terra'
  | 'portao-desenho-lua'
  | 'encarnacao';

export type AstrologyModuleType =
  | 'sol'
  | 'ascendente'
  | 'lua'
  | 'meio-ceu'
  | 'casa-dinheiro'
  | 'casa-comunicacao'
  | 'elemento-fogo'
  | 'elemento-terra'
  | 'elemento-ar'
  | 'elemento-agua'
  | 'conclusao';

export type PerfectPlainModuleType = 'perfect-plain';

export class Topic {
  title!: string;
  items!: string[];

  constructor(data: Partial<Topic>) {
    if (data) {
      Object.assign(this, data);
    }
  }
}

export class Supply {
  id!: string;
  pillar!: string;
  module!:
    | HumanDesignModuleType
    | NumerologyModuleType
    | AstrologyModuleType
    | PerfectPlainModuleType;
  userId!: string;
  topics!: Topic[];
  /** Spec 013: última edição manual (ISO). Ausente = texto como a IA gerou. */
  editadoEm?: string;
  /** Spec 013: id de quem fez a última edição manual. */
  editadoPor?: string;

  /** Documento do Firestore → entidade, preservando a marca de edição. */
  static fromDoc(data: {
    pillar: string;
    module: string;
    userId: string;
    topics: Topic[];
    editadoEm?: string;
    editadoPor?: string;
  }): Supply {
    const supply = new Supply(
      data.pillar,
      data.module,
      data.userId,
      data.topics.map((t) => ({ title: t.title, items: [...t.items] })),
    );
    supply.editadoEm = data.editadoEm;
    supply.editadoPor = data.editadoPor;
    return supply;
  }

  constructor(pillar: string, module: string, userId: string, topics: Topic[]) {
    this.pillar = pillar;
    this.module = this.validateModuleByPillar(pillar, module)!;
    this.userId = userId;
    this.topics = topics;
    this.id = this.generateId();
  }

  /**
   * Spec 013: troca **um** tópico (título e itens) e grava a marca de edição
   * manual. Índice fora da lista → 404; não cria nem apaga tópicos.
   */
  editarTopico(
    indice: number,
    topico: { title: string; items: string[] },
    editadoPor: string,
    editadoEm: string,
  ): void {
    if (
      !Number.isInteger(indice) ||
      indice < 0 ||
      indice >= this.topics.length
    ) {
      throw new NotFoundException('Tópico não encontrado.');
    }
    this.topics[indice] = { title: topico.title, items: [...topico.items] };
    this.editadoPor = editadoPor;
    this.editadoEm = editadoEm;
  }

  validateModuleByPillar(pillar: string, module) {
    switch (pillar) {
      case 'human-design':
        return this.validateHumanDesignModule(module);
      case 'numerology':
        return this.validateNumerologyModule(module);
      case 'astrology':
        return this.validateAstrologyModule(module);
      case 'perfect-plain':
        return this.validatePerfectPlainModule(module);
    }
  }

  validatePerfectPlainModule(module: string) {
    if (!validPerfectPlainModules.includes(module)) {
      throw new HttpException(
        `"${module}" is not a valid Perfect Plain Module.`,
        HttpStatus.CONFLICT,
      );
    }
    return module as PerfectPlainModuleType;
  }

  validateHumanDesignModule(module: string) {
    if (!validHumanDesignModules.includes(module)) {
      throw new HttpException(
        `"${module}" is not a valid Human Design Module.`,
        HttpStatus.CONFLICT,
      );
    }
    return module as HumanDesignModuleType;
  }

  validateNumerologyModule(module: string) {
    if (!validNumerologyModules.includes(module)) {
      throw new HttpException(
        `"${module}" is not a valid Numerology Module.`,
        HttpStatus.CONFLICT,
      );
    }
    return module as NumerologyModuleType;
  }

  validateAstrologyModule(module: string) {
    if (!validAstrologyModules.includes(module)) {
      throw new HttpException(
        `"${module}" is not a valid Astrology Module.`,
        HttpStatus.CONFLICT,
      );
    }
    return module as AstrologyModuleType;
  }

  generateId() {
    return `${this.userId}-${this.pillar}-${this.module}`;
  }
}
