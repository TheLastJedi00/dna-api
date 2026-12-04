/**
 * Valor das letras na Numerologia Cabalística, como no NumWeb e na planilha
 * da Analista (spec 012, Estratégia 4).
 */
const TABELA: Record<string, number> = {
  A: 1,
  I: 1,
  J: 1,
  Q: 1,
  Y: 1,
  B: 2,
  K: 2,
  R: 2,
  C: 3,
  G: 3,
  L: 3,
  S: 3,
  D: 4,
  M: 4,
  T: 4,
  E: 5,
  H: 5,
  N: 5,
  U: 6,
  V: 6,
  W: 6,
  X: 6,
  O: 7,
  Z: 7,
  F: 8,
  P: 8,
};

const VOGAIS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);

/** Acentos (marcas combinantes do Unicode) e o que fazem com o valor. */
const ACENTOS: Record<string, (valor: number) => number> = {
  '\u0301': (v) => v + 2, // agudo
  '\u0300': (v) => v * 2, // grave
  '\u0308': (v) => v * 2, // trema
  '\u0303': (v) => v + 3, // til
  '\u0302': (v) => v + 7, // circunflexo
  '\u030A': (v) => v + 7, // bolinha (å)
  '\u0327': () => 6, // cedilha: Ç vale 6
};

const APOSTROFOS = new Set(["'", '’', '‘', '`']);

export interface Letra {
  valor: number;
  vogal: boolean;
}

/** Valor de uma letra, com acento; 0 se não for letra da tabela. */
export function valorDaLetra(caractere: string): number {
  const [base, ...marcas] = caractere.normalize('NFD').toUpperCase();
  let valor = TABELA[base] ?? 0;
  for (const marca of marcas) {
    valor = ACENTOS[marca]?.(valor) ?? valor;
  }
  return valor;
}

/**
 * Letras do nome, por palavra. Espaço e hífen separam palavras; apóstrofo
 * soma 2 à letra anterior; outros sinais são ignorados. Partículas ("da",
 * "dos") contam, porque fazem parte do nome registrado.
 */
export function letrasDoNome(nome: string): Letra[][] {
  const palavras: Letra[][] = [];
  let atual: Letra[] = [];
  const fechar = () => {
    if (atual.length > 0) palavras.push(atual);
    atual = [];
  };
  // Agrupa cada letra com as marcas de acento que vêm depois dela.
  for (const [caractere] of nome.normalize('NFD').matchAll(/.\p{M}*/gu)) {
    if (/[\s-]/.test(caractere)) {
      fechar();
    } else if (APOSTROFOS.has(caractere)) {
      const anterior = atual[atual.length - 1];
      if (anterior) anterior.valor += 2;
    } else {
      const valor = valorDaLetra(caractere);
      if (valor > 0) {
        const base = caractere.normalize('NFD')[0].toUpperCase();
        atual.push({ valor, vogal: VOGAIS.has(base) });
      }
    }
  }
  fechar();
  return palavras;
}

export function somaDe(letras: Letra[]): number {
  return letras.reduce((soma, letra) => soma + letra.valor, 0);
}
