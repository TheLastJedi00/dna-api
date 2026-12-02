import { EM_DIANTE, FAIXAS } from '../../numerology/numerology.constants';
import {
  formatarPeriodo,
  periodoValido,
} from '../../numerology/periodo-ano-pessoal';
import { Resultado, chave, ehInteiroEntre, novoResultado } from './resultado';

type Doc = Record<string, unknown>;
interface Periodo {
  inicio?: unknown;
  fim?: unknown;
  numero?: unknown;
}

/**
 * No último período, um ano a partir deste foi usado em produção para dizer
 * "sem fim" (`2200`, `2220`): vira "em diante".
 */
const ANO_SEM_FIM = 2200;

/** Fins de período em aberto que aparecem nos dados: viram "em diante". */
const EM_ABERTO = new Set([
  '?',
  '-',
  '—',
  '...',
  'em diante',
  'diante',
  'em aberto',
  'aberto',
]);

const PERFIL = [
  'motivacao',
  'impressao',
  'expressao',
  'destino',
  'missao',
  'data_natalicia',
  'numero_psiquico',
  'talento_oculto',
];

const LISTAS = [
  ['ciclos_de_vida', FAIXAS.numero],
  ['desafios', FAIXAS.desafio],
  ['momentos_decisivos', FAIXAS.numero],
] as const;

// --------------------------------------------------------------------------
// Ano pessoal
// --------------------------------------------------------------------------

const DATA = String.raw`(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})`;
const DE_ATE = new RegExp(
  String.raw`^de\s+${DATA}\s+(?:até|ate|a)\s+${DATA}$`,
  'i',
);
const SO_ATE = new RegExp(String.raw`^(?:até|ate)\s+${DATA}$`, 'i');
const SO_ANO = /^(\d{4})$/;
/** Só a data (produção): é o fim do período se for a véspera do aniversário. */
const SO_DATA = new RegExp(String.raw`^${DATA}$`);

/** Ano com 2 dígitos é deste século (os dados são de 2020 em diante). */
const ano = (texto: string) =>
  Number(texto.length === 2 ? `20${texto}` : texto);
const dataDe = (dia: string, mes: string, a: string) =>
  new Date(ano(a), Number(mes) - 1, Number(dia));

const somarDias = (d: Date, dias: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias);
const somarAnos = (d: Date, anos: number) =>
  new Date(d.getFullYear() + anos, d.getMonth(), d.getDate());

/** `aaaa-mm-dd` (input de data) ou `dd/mm/aaaa`. */
function lerNascimento(texto?: string): { dia: number; mes: number } | null {
  if (!texto) return null;
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(texto);
  if (m) return { dia: Number(m[3]), mes: Number(m[2]) };
  m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto);
  return m ? { dia: Number(m[1]), mes: Number(m[2]) } : null;
}

/** Texto gravado → período no formato novo, ou `null` se não der. */
function converterValidade(
  texto: string,
  nascimento: string | undefined,
): string | null {
  const t = texto.trim();
  let m = DE_ATE.exec(t);
  if (m) {
    return formatarPeriodo({
      inicio: dataDe(m[1], m[2], m[3]),
      fim: dataDe(m[4], m[5], m[6]),
    });
  }
  m = SO_ATE.exec(t);
  if (m) {
    const fim = dataDe(m[1], m[2], m[3]);
    return formatarPeriodo({ inicio: somarDias(somarAnos(fim, -1), 1), fim });
  }
  const aniversario = lerNascimento(nascimento);
  m = SO_DATA.exec(t);
  if (m) {
    const fim = dataDe(m[1], m[2], m[3]);
    const vespera = somarDias(fim, 1);
    const ehVespera =
      aniversario &&
      vespera.getDate() === aniversario.dia &&
      vespera.getMonth() + 1 === aniversario.mes;
    return ehVespera
      ? formatarPeriodo({ inicio: somarDias(somarAnos(fim, -1), 1), fim })
      : null;
  }
  m = SO_ANO.exec(t);
  if (m && aniversario) {
    const inicio = new Date(Number(m[1]), aniversario.mes - 1, aniversario.dia);
    return formatarPeriodo({
      inicio,
      fim: somarDias(somarAnos(inicio, 1), -1),
    });
  }
  return null;
}

function migrarAnoPessoal(
  doc: Doc,
  nascimento: string | undefined,
  r: Resultado,
) {
  const ano = (doc.ano_pessoal ?? {}) as Record<
    string,
    { numero?: unknown; validade?: unknown } | undefined
  >;
  for (const qual of ['atual', 'proximo']) {
    const { numero, validade } = ano[qual] ?? {};
    if (!ehInteiroEntre(numero, ...FAIXAS.anoPessoal)) {
      r.pendencias.push({
        campo: `ano_pessoal.${qual}.numero`,
        valor: numero,
        motivo: 'Número do ano pessoal fora de 1 a 9.',
      });
    }
    if (periodoValido(validade)) continue;
    const novo =
      typeof validade === 'string'
        ? converterValidade(validade, nascimento)
        : null;
    if (novo && periodoValido(novo)) {
      r.mudancas[`ano_pessoal.${qual}.validade`] = novo;
    } else {
      r.pendencias.push({
        campo: `ano_pessoal.${qual}.validade`,
        valor: validade,
        motivo: nascimento
          ? 'Validade não convertível em período.'
          : 'Validade não convertível em período (sem data de nascimento do usuário).',
      });
    }
  }
}

// --------------------------------------------------------------------------
// Períodos
// --------------------------------------------------------------------------

function migrarLista(
  doc: Doc,
  nome: string,
  [min, max]: readonly [number, number],
  r: Resultado,
) {
  const lista = (doc[nome] as Periodo[] | undefined) ?? [];
  const [anoMin, anoMax] = FAIXAS.ano;
  let mudou = false;
  const nova = lista.map((p, i) => {
    const ultimo = i === lista.length - 1;
    const pendencia = (campo: string, valor: unknown, motivo: string) =>
      r.pendencias.push({ campo: `${nome}.${i}.${campo}`, valor, motivo });

    if (!ehInteiroEntre(p.inicio, anoMin, anoMax)) {
      pendencia('inicio', p.inicio, 'Início não é um ano (parece idade?).');
    }

    let fim = p.fim;
    // Ano gravado como texto (`"2021"`) vira número.
    if (typeof fim === 'string' && /^\d{4}$/.test(fim.trim())) {
      fim = Number(fim.trim());
      mudou = true;
    }
    if (ultimo && typeof fim === 'number' && fim >= ANO_SEM_FIM) {
      fim = EM_DIANTE;
      mudou = true;
    }
    if (typeof fim === 'string') {
      if (ultimo && EM_ABERTO.has(chave(fim))) {
        if (fim !== EM_DIANTE) {
          fim = EM_DIANTE;
          mudou = true;
        }
      } else {
        pendencia(
          'fim',
          p.fim,
          'Texto no fim de um período que não é o último.',
        );
      }
    } else if (!ehInteiroEntre(fim, anoMin, anoMax)) {
      pendencia('fim', p.fim, 'Fim não é um ano (parece idade?).');
    }

    if (!ehInteiroEntre(p.numero, min, max)) {
      pendencia('numero', p.numero, `Número fora de ${min} a ${max}.`);
    }
    return { ...p, fim };
  });
  if (mudou) r.mudancas[nome] = nova;
}

// --------------------------------------------------------------------------
// Perfil e extras
// --------------------------------------------------------------------------

function conferirPerfil(doc: Doc, r: Resultado) {
  const perfil = (doc.perfil ?? {}) as Record<string, unknown>;
  PERFIL.forEach((campo) => {
    if (!ehInteiroEntre(perfil[campo], ...FAIXAS.numero)) {
      r.pendencias.push({
        campo: `perfil.${campo}`,
        valor: perfil[campo],
        motivo: 'Número fora de 1 a 33.',
      });
    }
  });
}

function conferirExtras(doc: Doc, r: Resultado) {
  const extras = (doc.extras ?? {}) as Record<string, unknown>;
  for (const lista of ['tendencias_ocultas', 'numeros_favoraveis']) {
    ((extras[lista] as unknown[] | undefined) ?? []).forEach((valor, i) => {
      if (!ehInteiroEntre(valor, ...FAIXAS.lista)) {
        r.pendencias.push({
          campo: `extras.${lista}.${i}`,
          valor,
          motivo: 'Número fora de 1 a 99.',
        });
      }
    });
  }
  if (
    !ehInteiroEntre(
      extras.respostas_subconscientes,
      ...FAIXAS.respostasSubconscientes,
    )
  ) {
    r.pendencias.push({
      campo: 'extras.respostas_subconscientes',
      valor: extras.respostas_subconscientes,
      motivo: 'Número fora de 2 a 9.',
    });
  }
}

/**
 * Converte um documento de `numerology` para as regras da spec 011.
 * `nascimento` é o `birthDate` do usuário, usado quando a validade só tem o ano.
 */
export function migrarNumerologia(doc: Doc, nascimento?: string): Resultado {
  const r = novoResultado();
  // Ordem do relatório: a mesma do formulário.
  conferirPerfil(doc, r);
  LISTAS.forEach(([nome, faixa]) => migrarLista(doc, nome, faixa, r));
  migrarAnoPessoal(doc, nascimento, r);
  conferirExtras(doc, r);
  return r;
}
