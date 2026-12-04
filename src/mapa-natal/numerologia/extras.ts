import { formatarPeriodo } from '../../numerology/periodo-ano-pessoal';
import { partesDaData } from './data';
import { letrasDoNome } from './letras';
import { reduzir, somaDosAlgarismos } from './reducao';

/**
 * Lições cármicas (números de 1 a 9 que não aparecem nos valores das letras,
 * com acento), respostas subconscientes (9 − quantidade de lições) e
 * tendências ocultas (números que aparecem 4 vezes ou mais). Spec 012,
 * Estratégia 4.
 */
export function extrasDoNome(nome: string) {
  const contagem = new Map<number, number>();
  for (const { valor } of letrasDoNome(nome).flat()) {
    contagem.set(valor, (contagem.get(valor) ?? 0) + 1);
  }
  const licoes_carmicas = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
    (n) => !contagem.has(n),
  );
  const tendencias_ocultas = [...contagem]
    .filter(([, vezes]) => vezes >= 4)
    .map(([valor]) => valor)
    .sort((a, b) => a - b);
  return {
    licoes_carmicas,
    respostas_subconscientes: 9 - licoes_carmicas.length,
    tendencias_ocultas,
  };
}

/** Data de hoje (`aaaa-mm-dd`) no horário de Brasília. */
export function hojeEmBrasilia(agora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(agora);
}

/** Ano pessoal que começa no aniversário do ano dado. */
function anoPessoalDe(dia: number, mes: number, ano: number) {
  return {
    numero: reduzir(somaDosAlgarismos(dia, mes, ano)),
    validade: formatarPeriodo({
      inicio: new Date(ano, mes - 1, dia),
      fim: new Date(ano + 1, mes - 1, dia - 1),
    }),
  };
}

/**
 * Ano pessoal atual e próximo: dia + mês + ano do último aniversário,
 * reduzido de 1 a 9. Antes do aniversário vale o ano anterior.
 */
export function anoPessoal(data: string, hoje = hojeEmBrasilia()) {
  const { dia, mes } = partesDaData(data);
  const agora = partesDaData(hoje);
  const jaFezAniversario =
    agora.mes > mes || (agora.mes === mes && agora.dia >= dia);
  const ano = jaFezAniversario ? agora.ano : agora.ano - 1;
  return {
    atual: anoPessoalDe(dia, mes, ano),
    proximo: anoPessoalDe(dia, mes, ano + 1),
  };
}
