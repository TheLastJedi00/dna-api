import { applyDecorators } from '@nestjs/common';
import { IsInt, Max, Min, ValidationOptions } from 'class-validator';
import { inteiroEntre } from './validation-messages';

/**
 * Inteiro dentro da faixa, com uma única mensagem em português para os três
 * casos (não inteiro, abaixo, acima). `each` vale para listas de números.
 */
export function InteiroEntre(
  min: number,
  max: number,
  options: Pick<ValidationOptions, 'each'> = {},
) {
  const opts = { ...options, message: inteiroEntre(min, max) };
  return applyDecorators(IsInt(opts), Min(min, opts), Max(max, opts));
}
