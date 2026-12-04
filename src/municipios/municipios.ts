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

/** Sem acento, sem caixa e com espaços simples, para comparar nomes. */
export function normalizarNome(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const POR_NOME_UF = new Map(
  TODOS.map((m) => [`${normalizarNome(m.nome)}|${m.uf}`, m]),
);

/**
 * Procura o município de um `birthPlace` em texto livre ("Cidade-UF", também
 * "Cidade/UF", "Cidade, UF", "Cidade - UF"), sem acento e sem caixa. A UF é a
 * sigla no fim do texto; o nome pode ter hífen ("Embu-Guaçu-SP"). Sem
 * correspondência exata devolve `null`: o cadastro precisa escolher a cidade.
 */
export function municipioPorTexto(texto: string): Municipio | null {
  const casamento = /^(.+?)\s*[-/,]\s*([A-Za-z]{2})$/.exec(
    (texto ?? '').trim(),
  );
  if (!casamento) {
    return null;
  }
  const [, nome, uf] = casamento;
  return POR_NOME_UF.get(`${normalizarNome(nome)}|${uf.toUpperCase()}`) ?? null;
}
