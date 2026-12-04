import {
  Municipio,
  municipioPorIbge,
  municipioPorTexto,
} from '../municipios/municipios';

/** Diferença, em minutos, entre a hora local do fuso e o UTC no instante dado. */
function deslocamentoEmMinutos(fuso: string, instante: number): number {
  const nome = new Intl.DateTimeFormat('en-US', {
    timeZone: fuso,
    timeZoneName: 'longOffset',
  })
    .formatToParts(new Date(instante))
    .find((parte) => parte.type === 'timeZoneName')?.value;
  const casamento = /GMT([+-])(\d{2}):(\d{2})/.exec(nome ?? '');
  if (!casamento) {
    return 0; // "GMT" puro
  }
  const [, sinal, horas, minutos] = casamento;
  const total = Number(horas) * 60 + Number(minutos);
  return sinal === '-' ? -total : total;
}

/**
 * Converte a data e a hora local do nascimento (`aaaa-mm-dd`, `hh:mm`) em
 * instante UTC, pelo fuso IANA do município. O banco de fusos do Node (ICU)
 * traz o horário de verão de cada ano e região (spec 012, Estratégia 3).
 *
 * - Hora que não existe (o relógio pulou no início do horário de verão): usa o
 *   fuso de antes da mudança.
 * - Hora que acontece duas vezes (o relógio voltou no fim): usa a primeira.
 */
export function instanteUtc(data: string, hora: string, fuso: string): Date {
  const [ano, mes, dia] = data.split('-').map(Number);
  const [h, m] = hora.split(':').map(Number);
  const comoUtc = Date.UTC(ano, mes - 1, dia, h, m);
  const MINUTO = 60_000;
  const HORA = 60 * MINUTO;

  // Fusos possíveis em volta do horário: o de algumas horas antes e o de
  // algumas horas depois. Ficam os que reproduzem a hora local pedida.
  const candidatos = [
    deslocamentoEmMinutos(fuso, comoUtc - 6 * HORA),
    deslocamentoEmMinutos(fuso, comoUtc + 6 * HORA),
  ];
  const validos = [...new Set(candidatos)]
    .map((desloc) => comoUtc - desloc * MINUTO)
    .filter(
      (instante) =>
        instante + deslocamentoEmMinutos(fuso, instante) * MINUTO === comoUtc,
    )
    .sort((a, b) => a - b);
  if (validos.length > 0) {
    return new Date(validos[0]);
  }
  // Hora inexistente: fuso de antes da mudança.
  return new Date(comoUtc - candidatos[0] * MINUTO);
}

/**
 * Município do nascimento: pelo código IBGE quando o cadastro já o tem; senão,
 * pelo texto "Cidade-UF" dos cadastros antigos. `null` quando não se acha.
 */
export function localDoNascimento(usuario: {
  birthPlace?: string;
  birthPlaceIbge?: number;
}): Municipio | null {
  if (usuario.birthPlaceIbge) {
    return municipioPorIbge(usuario.birthPlaceIbge);
  }
  return usuario.birthPlace ? municipioPorTexto(usuario.birthPlace) : null;
}
