import { partesDaData } from './data';
import { numerosDoNome } from './nome';
import { MESTRES, reduzir, somaDosAlgarismos } from './reducao';

/**
 * Perfil numerológico (spec 012, Estratégia 4), na forma do
 * `PerfilNumerologicoDto` da spec 011.
 */
export function perfilNumerologico(nome: string, data: string) {
  const { dia, mes, ano } = partesDaData(data);
  const { motivacao, impressao, expressao } = numerosDoNome(nome);
  // Todos os algarismos da data de uma vez, mantendo 11 e 22.
  const destino = reduzir(somaDosAlgarismos(dia, mes, ano), MESTRES);
  return {
    motivacao,
    impressao,
    expressao,
    destino,
    // 11 e 22 entram como estão; 33 reduz (22 + 11 → 6).
    missao: reduzir(expressao + destino, MESTRES),
    data_natalicia: dia,
    numero_psiquico: reduzir(dia),
    talento_oculto: reduzir(motivacao + expressao, MESTRES),
  };
}
