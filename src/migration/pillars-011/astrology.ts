import {
  CASAS,
  PLANETAS_POR_ELEMENTO,
  SIGNOS,
} from '../../astrology/astrology.constants';
import { Resultado, chave, ehInteiroEntre, novoResultado } from './resultado';

type Doc = Record<string, unknown>;
type Signo = (typeof SIGNOS)[number];

/** Só caixa e acento: nenhum outro sinônimo é aceito. */
const SIGNO = new Map<string, Signo>(SIGNOS.map((s) => [chave(s), s]));

const PONTOS = [
  'triadeAstrologica.sol',
  'triadeAstrologica.ascendente',
  'triadeAstrologica.lua',
  'meioDoCeu',
  'dinheiro',
  'comunicacao',
];

const ELEMENTOS = ['fogo', 'terra', 'ar', 'agua'];

function ler(doc: Doc, caminho: string): Record<string, unknown> {
  return (caminho
    .split('.')
    .reduce<unknown>(
      (atual, parte) => (atual as Record<string, unknown> | undefined)?.[parte],
      doc,
    ) ?? {}) as Record<string, unknown>;
}

/** Converte um documento de `astrology` para as regras da spec 011. */
export function migrarAstrologia(doc: Doc): Resultado {
  const r = novoResultado();

  for (const caminho of PONTOS) {
    const ponto = ler(doc, caminho);
    const signo =
      typeof ponto.signo === 'string'
        ? SIGNO.get(chave(ponto.signo))
        : undefined;
    if (!signo) {
      r.pendencias.push({
        campo: `${caminho}.signo`,
        valor: ponto.signo,
        motivo: 'Signo fora da lista dos 12.',
      });
    } else if (signo !== ponto.signo) {
      r.mudancas[`${caminho}.signo`] = signo;
    }
    if (!ehInteiroEntre(ponto.casaAstrologica, ...CASAS)) {
      r.pendencias.push({
        campo: `${caminho}.casaAstrologica`,
        valor: ponto.casaAstrologica,
        motivo: 'Casa fora de 1 a 12.',
      });
    }
  }

  const elementos = ler(doc, 'elementos');
  for (const elemento of ELEMENTOS) {
    if (!ehInteiroEntre(elementos[elemento], ...PLANETAS_POR_ELEMENTO)) {
      r.pendencias.push({
        campo: `elementos.${elemento}`,
        valor: elementos[elemento],
        motivo: 'Elemento fora de 0 a 10 planetas.',
      });
    }
  }

  return r;
}
