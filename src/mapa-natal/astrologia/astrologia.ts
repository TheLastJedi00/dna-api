import { CreateAstrologyDto } from '../../astrology/dto/create-astrology.dto';
import { Coordenadas, Efemerides, Posicoes } from '../efemerides';
import { casaDe, signoDe } from '../roda';
import { longitudeDeQuiron } from './quiron';

type Signo = ReturnType<typeof signoDe>;

/** Corpos da Astrologia, na ordem tradicional (é a ordem de listagem). */
const PLANETAS: [keyof Posicoes, string][] = [
  ['sol', 'Sol'],
  ['lua', 'Lua'],
  ['mercurio', 'Mercúrio'],
  ['venus', 'Vênus'],
  ['marte', 'Marte'],
  ['jupiter', 'Júpiter'],
  ['saturno', 'Saturno'],
  ['urano', 'Urano'],
  ['netuno', 'Netuno'],
  ['plutao', 'Plutão'],
];
const NODO: [keyof Posicoes, string] = ['nodo_norte', 'Nodo Norte'];

const ELEMENTO_DO_SIGNO: Record<Signo, 'fogo' | 'terra' | 'ar' | 'agua'> = {
  Áries: 'fogo',
  Leão: 'fogo',
  Sagitário: 'fogo',
  Touro: 'terra',
  Virgem: 'terra',
  Capricórnio: 'terra',
  Gêmeos: 'ar',
  Libra: 'ar',
  Aquário: 'ar',
  Câncer: 'agua',
  Escorpião: 'agua',
  Peixes: 'agua',
};

/** O que pode entrar na contagem dos elementos. */
export type PontoDosElementos =
  | 'planetas'
  | 'nodo_norte'
  | 'quiron'
  | 'ascendente'
  | 'meio_do_ceu';

/**
 * Os pontos da tabela de elementos do astro.com, o software da Analista
 * (decisão 12): 10 planetas, Nodo verdadeiro, Quíron, Ascendente e MC.
 */
export const PONTOS_DO_ASTRO_COM: PontoDosElementos[] = [
  'planetas',
  'nodo_norte',
  'quiron',
  'ascendente',
  'meio_do_ceu',
];

export interface OpcoesDaAstrologia {
  elementos?: PontoDosElementos[];
  /** Nodo Norte aparece nos planetas da casa (registro do dev: sim). */
  nodoNasCasas?: boolean;
  /** Quíron aparece nos planetas da casa (a Analista usa: sim). */
  quironNasCasas?: boolean;
}

const juntar = (nomes: string[]) =>
  nomes.length <= 1
    ? nomes.join('')
    : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;

/**
 * Texto de `planetas` no formato da Analista: os do mesmo signo do ponto sem
 * sufixo; os de outro signo agrupados com "em <Signo>". Ex.:
 * "Mercúrio e Marte, Nodo Norte em Câncer". Nenhum → `null`.
 */
export function listarPlanetas(
  signoDoPonto: string,
  planetas: { nome: string; signo: string }[],
): string | null {
  const porSigno = new Map<string, string[]>();
  for (const { nome, signo } of planetas) {
    porSigno.set(signo, [...(porSigno.get(signo) ?? []), nome]);
  }
  const grupos = [...porSigno].sort(([a], [b]) =>
    a === signoDoPonto ? -1 : b === signoDoPonto ? 1 : 0,
  );
  const partes = grupos.map(([signo, nomes]) =>
    signo === signoDoPonto ? juntar(nomes) : `${juntar(nomes)} em ${signo}`,
  );
  return partes.length > 0 ? partes.join(', ') : null;
}

/**
 * Astrologia a partir do instante UTC e do local do nascimento, na forma do
 * `CreateAstrologyDto` da spec 011 (spec 012, Estratégia 1 e decisão 5:
 * `planetas` = os que estão naquela casa).
 */
export function calcularAstrologia(
  userId: string,
  instante: Date,
  local: Coordenadas,
  efemerides: Efemerides,
  opcoes: OpcoesDaAstrologia = {},
): CreateAstrologyDto {
  const {
    elementos = PONTOS_DO_ASTRO_COM,
    nodoNasCasas = true,
    quironNasCasas = true,
  } = opcoes;
  const p = efemerides.posicoes(instante);
  const { cuspides, ascendente, meioDoCeu } = efemerides.casas(instante, local);
  const quiron = longitudeDeQuiron(instante);
  // Na ordem do astro.com: planetas, Nodo e Quíron.
  const corpos: { chave: string; nome: string; longitude: number }[] = [
    ...(nodoNasCasas ? [...PLANETAS, NODO] : PLANETAS).map(([c, nome]) => ({
      chave: c,
      nome,
      longitude: p[c],
    })),
    ...(quironNasCasas && quiron !== null
      ? [{ chave: 'quiron', nome: 'Quíron', longitude: quiron }]
      : []),
  ];
  const casaDoCorpo = (corpo: keyof Posicoes) => casaDe(p[corpo], cuspides);

  const ponto = (signo: Signo, casa: number, excluir?: keyof Posicoes) => ({
    signo,
    casaAstrologica: casa,
    planetas: listarPlanetas(
      signo,
      corpos
        .filter(
          ({ chave, longitude }) =>
            chave !== excluir && casaDe(longitude, cuspides) === casa,
        )
        .map(({ nome, longitude }) => ({ nome, signo: signoDe(longitude) })),
    ),
  });

  const longitudesDosElementos: number[] = [
    ...(elementos.includes('planetas') ? PLANETAS.map(([c]) => p[c]) : []),
    ...(elementos.includes('nodo_norte') ? [p.nodo_norte] : []),
    ...(elementos.includes('quiron') && quiron !== null ? [quiron] : []),
    ...(elementos.includes('ascendente') ? [ascendente] : []),
    ...(elementos.includes('meio_do_ceu') ? [meioDoCeu] : []),
  ];
  const contagem = { fogo: 0, terra: 0, ar: 0, agua: 0 };
  for (const longitude of longitudesDosElementos) {
    contagem[ELEMENTO_DO_SIGNO[signoDe(longitude)]]++;
  }

  return {
    userId,
    triadeAstrologica: {
      sol: ponto(signoDe(p.sol), casaDoCorpo('sol'), 'sol'),
      ascendente: ponto(signoDe(ascendente), 1),
      lua: ponto(signoDe(p.lua), casaDoCorpo('lua'), 'lua'),
    },
    meioDoCeu: ponto(signoDe(meioDoCeu), 10),
    dinheiro: ponto(signoDe(cuspides[1]), 2),
    comunicacao: ponto(signoDe(cuspides[2]), 3),
    elementos: contagem,
  };
}
