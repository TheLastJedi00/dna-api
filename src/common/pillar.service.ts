import { NotFoundException } from '@nestjs/common';
import { BaseFirestoreRepository } from '../firebase/base-firestore.repository';
import { CamposDeRevisao } from './revisao';

/**
 * Regra comum dos três pilares (human-design, numerology, astrology):
 * create/findOne/findOneByUser/checkExistence/update/remove.
 * Cada serviço concreto informa o repositório, o nome da coleção (para as
 * mensagens de erro) e como instanciar a entidade a partir do DTO de criação.
 */
export abstract class PillarService<
  TEntity extends { id: string } & CamposDeRevisao,
  TCreateDto,
  TUpdateDto,
> {
  constructor(
    protected readonly repository: BaseFirestoreRepository<TEntity>,
    protected readonly collectionName: string,
  ) {}

  protected abstract instantiate(dto: TCreateDto): TEntity;

  /** Pilar feito à mão pela Analista. */
  async create(dto: TCreateDto): Promise<void> {
    const obj = this.instantiate(dto);
    obj.origem = 'manual';
    await this.repository.create(obj);
  }

  /** Pilar calculado do cadastro: fica "A revisar" até a Analista confirmar. */
  async criarAutomatico(dto: TCreateDto, calculadoCom: string): Promise<void> {
    const obj = this.instantiate(dto);
    obj.origem = 'automatico';
    obj.revisao = 'a_revisar';
    obj.calculadoCom = calculadoCom;
    await this.repository.create(obj);
  }

  /** Novo cálculo de um pilar ainda "A revisar": troca o conteúdo, mesmo id. */
  async recalcular(
    id: string,
    dto: TCreateDto,
    calculadoCom: string,
  ): Promise<void> {
    await this.repository.update(id, {
      ...(dto as Partial<TEntity>),
      calculadoCom,
    });
  }

  /** Pilar revisado ou manual cujos dados de nascimento mudaram depois. */
  async marcarNascimentoAlterado(id: string): Promise<void> {
    await this.repository.update(id, {
      nascimentoAlterado: true,
    } as Partial<TEntity>);
  }

  /** Pilar do usuário, ou `null` (sem 404). */
  async findByUser(userId: string): Promise<TEntity | null> {
    return this.repository.findByUserId(userId);
  }

  async findOne(id: string): Promise<TEntity> {
    const data = await this.repository.findById(id);
    if (!data) {
      throw new NotFoundException(
        `Doc with ID ${id} not found in ${this.collectionName} collection.`,
      );
    }
    return data;
  }

  async findOneByUser(userId: string): Promise<TEntity> {
    const data = await this.repository.findByUserId(userId);
    if (!data) {
      throw new NotFoundException(
        `Doc with User ID ${userId} not found in ${this.collectionName} collection.`,
      );
    }
    return data;
  }

  async checkExistence(userId: string): Promise<boolean> {
    return !!(await this.repository.findByUserId(userId));
  }

  /** Salvar o pilar é revisá-lo (spec 012, decisão 2). */
  async update(id: string, dto: TUpdateDto, revisorId: string): Promise<void> {
    await this.findOne(id);
    return this.repository.update(id, {
      ...(dto as Partial<TEntity>),
      ...this.revisado(revisorId),
    });
  }

  /** "Confirmar sem alterar" (spec 012, Estratégia 6). */
  async confirmar(id: string, revisorId: string): Promise<void> {
    await this.findOne(id);
    return this.repository.update(
      id,
      this.revisado(revisorId) as Partial<TEntity>,
    );
  }

  private revisado(revisorId: string): CamposDeRevisao {
    return {
      revisao: 'revisado',
      revisadoPor: revisorId,
      revisadoEm: new Date().toISOString(),
      nascimentoAlterado: false,
    };
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    return this.repository.delete(id);
  }
}
