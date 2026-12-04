import { MUNICIPIOS_CSV } from './municipios.data';

/** Município com o que o cálculo do mapa natal precisa (spec 012, Estratégia 3). */
export interface Municipio {
  ibge: number;
  nome: string;
  uf: string;
  latitude: number;
  longitude: number;
  /** Fuso IANA, com o histórico de horário de verão da região. */
  fuso: string;
}

/**
 * Fuso por UF. A base de origem traz só o fuso atual (Belém e Manaus como
 * São Paulo, por exemplo), o que erraria o horário de verão de anos passados;
 * por isso o fuso é o da zona IANA de cada região. Exceções: Fernando de
 * Noronha (`Noronha`) e o oeste do Amazonas (`Eirunepe`), marcadas no gerador.
 */
export const UFS = [
  'AC',
  'AL',
  'AM',
  'AP',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MG',
  'MS',
  'MT',
  'PA',
  'PB',
  'PE',
  'PI',
  'PR',
  'RJ',
  'RN',
  'RO',
  'RR',
  'RS',
  'SC',
  'SE',
  'SP',
  'TO',
] as const;

function carregar(): Municipio[] {
  return MUNICIPIOS_CSV.split('\n').map((linha) => {
    const [ibge, nome, uf, latitude, longitude, fuso] = linha.split(';');
    return {
      ibge: Number(ibge),
      nome,
      uf,
      latitude: Number(latitude),
      longitude: Number(longitude),
      fuso: `America/${fuso}`,
    };
  });
}

const TODOS = carregar();
const POR_IBGE = new Map(TODOS.map((m) => [m.ibge, m]));
const POR_UF = new Map<string, Municipio[]>();
for (const m of TODOS) {
  POR_UF.set(m.uf, [...(POR_UF.get(m.uf) ?? []), m]);
}
for (const lista of POR_UF.values()) {
  lista.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function municipiosDaUf(uf: string): Municipio[] {
  return POR_UF.get(uf) ?? [];
}

export function municipioPorIbge(ibge: number): Municipio | null {
  return POR_IBGE.get(ibge) ?? null;
}
