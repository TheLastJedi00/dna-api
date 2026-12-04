import { Letra, letrasDoNome, somaDe } from './letras';
import { MESTRES, reduzir } from './reducao';

/**
 * Reduz mantendo 11 e 22. Também dá número mestre quando a soma dos valores
 * de cada palavra, já reduzidos a um algarismo, é 11 ou 22 (Jorge Ramos:
 * Jorge 3 + Ramos 8 = 11). Regra conferida em 19 mapas do NumWeb.
 */
function reduzirComPalavras(palavras: Letra[][]): number {
  const porPalavra = palavras
    .map((letras) => reduzir(somaDe(letras)))
    .reduce((soma, n) => soma + n, 0);
  if (MESTRES.includes(porPalavra)) {
    return porPalavra;
  }
  return reduzir(somaDe(palavras.flat()), MESTRES);
}

export function numerosDoNome(nome: string) {
  const palavras = letrasDoNome(nome);
  const vogais = palavras.map((letras) => letras.filter((l) => l.vogal));
  const consoantes = palavras.flat().filter((l) => !l.vogal);
  return {
    motivacao: reduzirComPalavras(vogais),
    impressao: reduzir(somaDe(consoantes)),
    expressao: reduzirComPalavras(palavras),
  };
}
