import { normalizarNome } from '../municipios/municipios';

/**
 * Comparação campo a campo entre o que a Analista gravou e o que o sistema
 * calcula (spec 012, Estratégia 4). Usada pelo `scripts/calibrar-pilares-012.ts`.
 */
export type Campos = Record<string, unknown>;

export interface Comparacao {
  campo: string;
  esperado: unknown;
  calculado: unknown;
  igual: boolean;
}

/** `{ a: { b: 1 } }` → `{ 'a.b': 1 }` (listas pelo índice). */
export function achatar(valor: unknown, prefixo = ''): Campos {
  if (valor === null || typeof valor !== 'object') {
    return prefixo ? { [prefixo]: valor } : {};
  }
  const campos: Campos = {};
  for (const [chave, item] of Object.entries(valor)) {
    Object.assign(
      campos,
      achatar(item, prefixo ? `${prefixo}.${chave}` : chave),
    );
  }
  return campos;
}

const vazio = (valor: unknown) =>
  valor === undefined || valor === null || valor === '';

const comparavel = (valor: unknown) =>
  typeof valor === 'string' ? normalizarNome(valor) : JSON.stringify(valor);

export function comparar(gravado: Campos, calculado: Campos): Comparacao[] {
  return Object.keys(calculado)
    .filter((campo) => !vazio(gravado[campo]))
    .map((campo) => ({
      campo,
      esperado: gravado[campo],
      calculado: calculado[campo],
      igual: comparavel(gravado[campo]) === comparavel(calculado[campo]),
    }));
}

export function resumir(
  comparacoes: Comparacao[],
): { campo: string; total: number; acertos: number }[] {
  const porCampo = new Map<string, { total: number; acertos: number }>();
  for (const { campo, igual } of comparacoes) {
    const atual = porCampo.get(campo) ?? { total: 0, acertos: 0 };
    atual.total++;
    if (igual) atual.acertos++;
    porCampo.set(campo, atual);
  }
  return [...porCampo]
    .map(([campo, contagem]) => ({ campo, ...contagem }))
    .sort((a, b) => a.campo.localeCompare(b.campo));
}
