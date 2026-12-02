import { ValidateBy, ValidationOptions, buildMessage } from 'class-validator';
import { CENTROS } from '../human-design.constants';

const GRUPOS = ['definidos', 'indefinidos', 'abertos'] as const;

/** Nomes de um grupo gravado como texto, ex.: `"Garganta, G"` → `['Garganta', 'G']`. */
export function nomesDoGrupo(texto: string): string[] {
  return texto
    .split(',')
    .map((nome) => nome.trim())
    .filter((nome) => nome.length > 0);
}

/**
 * Os três grupos de centros juntos precisam listar os 9 centros de `CENTROS`,
 * cada um uma única vez. Grupo sem centro é `""` (spec 011, decisão 5).
 */
export function centrosCompletos(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) return false;
  const grupos = value as Record<string, unknown>;
  if (!GRUPOS.every((grupo) => typeof grupos[grupo] === 'string')) return false;

  const nomes = GRUPOS.flatMap((grupo) =>
    nomesDoGrupo(grupos[grupo] as string),
  );
  const validos = new Set<string>(CENTROS);
  return (
    nomes.length === CENTROS.length &&
    new Set(nomes).size === CENTROS.length &&
    nomes.every((nome) => validos.has(nome))
  );
}

export function IsCentrosCompletos(options?: ValidationOptions) {
  return ValidateBy(
    {
      name: 'isCentrosCompletos',
      validator: {
        validate: centrosCompletos,
        defaultMessage: buildMessage(
          () =>
            `$property: marque cada um dos 9 centros uma única vez (${CENTROS.join(', ')}).`,
          options,
        ),
      },
    },
    options,
  );
}
