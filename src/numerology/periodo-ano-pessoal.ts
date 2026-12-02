/**
 * Período do ano pessoal, gravado em `ano_pessoal.*.validade` como
 * `de dd/mm/aaaa até dd/mm/aaaa` (spec 011, decisão 10). Usado pelo DTO e
 * pelo script de repopulação.
 */
export interface Periodo {
  inicio: Date;
  fim: Date;
}

const FORMATO = /^de (\d{2})\/(\d{2})\/(\d{4}) até (\d{2})\/(\d{2})\/(\d{4})$/;

/** Data local, ou `null` se o dia não existir (ex.: 31/02). */
function data(dia: string, mes: string, ano: string): Date | null {
  const d = new Date(Number(ano), Number(mes) - 1, Number(dia));
  return d.getDate() === Number(dia) && d.getMonth() === Number(mes) - 1
    ? d
    : null;
}

export function lerPeriodo(texto: string): Periodo | null {
  const m = FORMATO.exec(texto);
  if (!m) return null;
  const inicio = data(m[1], m[2], m[3]);
  const fim = data(m[4], m[5], m[6]);
  return inicio && fim ? { inicio, fim } : null;
}

const ddmmaaaa = (d: Date) =>
  [
    String(d.getDate()).padStart(2, '0'),
    String(d.getMonth() + 1).padStart(2, '0'),
    d.getFullYear(),
  ].join('/');

export function formatarPeriodo({ inicio, fim }: Periodo): string {
  return `de ${ddmmaaaa(inicio)} até ${ddmmaaaa(fim)}`;
}

/** Fim depois do início e antes de completar 1 ano. */
export function periodoValido(texto: unknown): boolean {
  if (typeof texto !== 'string') return false;
  const periodo = lerPeriodo(texto);
  if (!periodo) return false;
  const limite = new Date(periodo.inicio);
  limite.setFullYear(limite.getFullYear() + 1);
  return periodo.fim > periodo.inicio && periodo.fim < limite;
}
