import { EM_DIANTE } from '../../numerology/numerology.constants';
import { partesDaData } from './data';
import { MESTRES, reduzir, somaDosAlgarismos } from './reducao';

interface Periodo {
  numero: number;
  inicio: number;
  fim: number | string;
}

/**
 * Ciclos de vida, momentos decisivos e desafios (spec 012, Estratégia 4), na
 * forma dos DTOs da spec 011: períodos em anos e "em diante" no último.
 */
export function periodosNumerologicos(data: string) {
  const { dia, mes, ano } = partesDaData(data);
  const destino = reduzir(somaDosAlgarismos(dia, mes, ano), MESTRES);

  // O 1º ciclo termina em ano + 37 − Destino; o 2º, 27 anos depois.
  const fim1 = ano + 37 - destino;
  const fim2 = fim1 + 27;

  // Ciclos: mês, dia e ano reduzidos, mantendo o 11.
  const ciclos_de_vida: Periodo[] = [
    { numero: reduzir(mes, [11]), inicio: ano, fim: fim1 },
    { numero: reduzir(dia, [11]), inicio: fim1, fim: fim2 },
    {
      numero: reduzir(somaDosAlgarismos(ano), [11]),
      inicio: fim2,
      fim: EM_DIANTE,
    },
  ];

  // Momentos: algarismos de dia + mês, dia + ano, a soma dos dois e mês + ano,
  // mantendo 11 e 22. O 1º termina com o 1º ciclo; o 2º e o 3º duram 9 anos.
  const m1 = reduzir(somaDosAlgarismos(dia, mes), MESTRES);
  const m2 = reduzir(somaDosAlgarismos(dia, ano), MESTRES);
  const m3 = reduzir(m1 + m2, MESTRES);
  const m4 = reduzir(somaDosAlgarismos(mes, ano), MESTRES);
  const momentos_decisivos: Periodo[] = [
    { numero: m1, inicio: ano, fim: fim1 },
    { numero: m2, inicio: fim1, fim: fim1 + 9 },
    { numero: m3, inicio: fim1 + 9, fim: fim1 + 18 },
    { numero: m4, inicio: fim1 + 18, fim: EM_DIANTE },
  ];

  // Desafios: dia, mês e ano reduzidos a um algarismo (11 → 2). O 1º vale
  // no 1º ciclo, o 2º no 2º, e o principal do nascimento em diante.
  const d = reduzir(dia);
  const m = reduzir(mes);
  const a = reduzir(somaDosAlgarismos(ano));
  const desafio1 = Math.abs(d - m);
  const desafio2 = Math.abs(d - a);
  const desafios: Periodo[] = [
    { numero: desafio1, inicio: ano, fim: fim1 },
    { numero: desafio2, inicio: fim1, fim: fim2 },
    { numero: Math.abs(desafio1 - desafio2), inicio: ano, fim: EM_DIANTE },
  ];

  return { ciclos_de_vida, momentos_decisivos, desafios };
}
