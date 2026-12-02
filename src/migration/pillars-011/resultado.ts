/**
 * Resultado da conversão de um documento (spec 011, Estratégia 8).
 *
 * `mudancas` usa caminhos com ponto (`centros_energeticos.definidos`), prontos
 * para o `update` do Firestore, e só traz o que de fato muda. Valor que não dá
 * para converter com segurança fica intacto e vira `pendencia`.
 */
export interface Pendencia {
  campo: string;
  valor: unknown;
  motivo: string;
}

export interface Resultado {
  mudancas: Record<string, unknown>;
  pendencias: Pendencia[];
}

export const novoResultado = (): Resultado => ({
  mudancas: {},
  pendencias: [],
});

/** Chave de comparação: minúsculas, sem acento e sem espaço sobrando. */
export const chave = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/** Monta um mapa de sinônimos indexado por `chave`. */
export function sinonimos<T extends string>(
  grupos: Record<T, string[]>,
): Map<string, T> {
  const mapa = new Map<string, T>();
  for (const [canonico, nomes] of Object.entries(grupos) as [T, string[]][]) {
    [canonico, ...nomes].forEach((nome) => mapa.set(chave(nome), canonico));
  }
  return mapa;
}

export const ehInteiroEntre = (valor: unknown, min: number, max: number) =>
  typeof valor === 'number' &&
  Number.isInteger(valor) &&
  valor >= min &&
  valor <= max;
