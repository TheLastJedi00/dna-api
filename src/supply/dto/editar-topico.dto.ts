import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export const TITULO_MAX = 200;
export const ITEM_MAX = 2000;
export const ITENS_MIN = 1;
export const ITENS_MAX = 30;

const aparar = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

const apararLista = ({ value }: { value: unknown }): unknown =>
  Array.isArray(value)
    ? value.map((v: unknown) => (typeof v === 'string' ? v.trim() : v))
    : value;

/**
 * Spec 013, Estratégia 2: corpo do PATCH de **um** tópico da análise. Não
 * cria nem apaga tópicos (decisão 3); `editadoPor`/`editadoEm` só a API grava.
 */
export class EditarTopicoDto {
  @Transform(aparar)
  @IsString({ message: '$property: escreva um texto.' })
  @IsNotEmpty({ message: '$property: escreva o título do tópico.' })
  @MaxLength(TITULO_MAX, {
    message: `$property: use no máximo ${TITULO_MAX} caracteres.`,
  })
  title!: string;

  @Transform(apararLista)
  @IsArray({ message: '$property: envie a lista de itens do tópico.' })
  @ArrayMinSize(ITENS_MIN, {
    message: '$property: o tópico precisa de pelo menos 1 item.',
  })
  @ArrayMaxSize(ITENS_MAX, {
    message: `$property: use no máximo ${ITENS_MAX} itens.`,
  })
  @IsString({ each: true, message: '$property: cada item precisa ser texto.' })
  @IsNotEmpty({
    each: true,
    message: '$property: preencha ou remova o item vazio.',
  })
  @MaxLength(ITEM_MAX, {
    each: true,
    message: `$property: cada item pode ter no máximo ${ITEM_MAX} caracteres.`,
  })
  items!: string[];
}
