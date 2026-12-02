import { ValidateBy, ValidationArguments, buildMessage } from 'class-validator';
import { EM_DIANTE, FAIXAS } from '../numerology.constants';

const [ANO_MIN, ANO_MAX] = FAIXAS.ano;

/**
 * `fim` de um período: ano da faixa e maior que o `inicio`, ou "em diante"
 * (spec 011, decisão 11). Onde o "em diante" pode aparecer é regra da lista,
 * ver `EmDianteSoNoUltimo`.
 */
export function fimValido(value: unknown, inicio: unknown): boolean {
  if (value === EM_DIANTE) return true;
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= ANO_MIN &&
    value <= ANO_MAX &&
    (typeof inicio !== 'number' || value > inicio)
  );
}

export function IsFimDoPeriodo() {
  return ValidateBy({
    name: 'isFimDoPeriodo',
    validator: {
      validate: (value: unknown, args?: ValidationArguments) =>
        fimValido(value, (args?.object as { inicio?: unknown })?.inicio),
      defaultMessage: buildMessage(
        () =>
          `$property: use um ano de ${ANO_MIN} a ${ANO_MAX} depois do início, ou "${EM_DIANTE}".`,
      ),
    },
  });
}

/** Só o último período de cada lista pode terminar "em diante". */
export function EmDianteSoNoUltimo() {
  return ValidateBy({
    name: 'emDianteSoNoUltimo',
    validator: {
      validate: (value: unknown) =>
        !Array.isArray(value) ||
        value
          .slice(0, -1)
          .every((p) => (p as { fim?: unknown })?.fim !== EM_DIANTE),
      defaultMessage: buildMessage(
        () => `$property: só o último período pode terminar "${EM_DIANTE}".`,
      ),
    },
  });
}
