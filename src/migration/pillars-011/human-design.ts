import {
  AUTORIDADES,
  CENTROS,
  DERIVADOS_DO_TIPO_AURICO,
  PERFIS,
  TIPOS_AURICOS,
} from '../../human-design/human-design.constants';
import {
  centrosCompletos,
  nomesDoGrupo,
} from '../../human-design/validators/is-centros-completos.validator';
import {
  Resultado,
  chave,
  ehInteiroEntre,
  novoResultado,
  sinonimos,
} from './resultado';

type Autoridade = (typeof AUTORIDADES)[number];
type Centro = (typeof CENTROS)[number];
type TipoAurico = (typeof TIPOS_AURICOS)[number];

/** Mapa fechado e revisável: o que não estiver aqui vira pendência. */
const AUTORIDADE = sinonimos<Autoridade>({
  Emocional: [
    'Plexo Solar',
    'Emocional - Plexo Solar',
    'Emocional (Plexo Solar)',
    'Emocional/Plexo Solar',
    'Solar Plexus',
  ],
  Sacral: [],
  Esplênica: ['Esplênico', 'Baço', 'Splenic'],
  Ego: [
    'Coração',
    'Ego/Coração',
    'Ego Manifestado',
    'Ego Projetado',
    'Ego Manifestada',
    'Ego Projetada',
  ],
  Autoprojetada: ['Auto Projetada', 'Auto-projetada', 'Self Projected'],
  Mental: ['Ambiente', 'Mental/Ambiente', 'Nenhuma', 'Sem autoridade'],
  Lunar: [],
});

const CENTRO = sinonimos<Centro>({
  Cabeça: ['Coroa'],
  Ajna: [],
  Garganta: [],
  G: ['Centro G', 'Identidade', 'Centro da Identidade', 'Self'],
  Coração: ['Ego', 'Ego/Coração', 'Coração/Ego', 'Vontade', 'Ego-Coração'],
  Sacral: [],
  'Plexo Solar': ['Emocional', 'Solar', 'Plexo Solar/Emocional'],
  Baço: ['Esplênico', 'Esplênica', 'Baço/Esplênico'],
  Raiz: [],
});

const TODOS = new Set(['todos', 'todos os centros']);
const NENHUM = new Set(['', 'nenhum', 'nenhuma', '-', '—', 'n/a', 'na']);
const GRUPOS = ['definidos', 'indefinidos', 'abertos'] as const;

const CANAL = /^\d{1,2}-\d{1,2}$/;
/** Canal gravado como texto em produção: `53-42: Canal da Maturação`. */
const CANAL_TEXTO = /^(\d{1,2}-\d{1,2})\s*(?::\s*(.*))?$/;
const PORTAO_TEXTO = /^\d{1,2}$/;
const PORTOES = /^(\d{1,2})\/(\d{1,2})\s*-\s*(\d{1,2})\/(\d{1,2})$/;

type Doc = Record<string, unknown>;

/** Converte um grupo de centros; `null` se algum nome não for reconhecido. */
function lerGrupo(texto: unknown): Centro[] | null {
  if (typeof texto !== 'string') return null;
  if (NENHUM.has(chave(texto))) return [];
  if (TODOS.has(chave(texto))) return [...CENTROS];
  const nomes = nomesDoGrupo(texto).map((nome) => CENTRO.get(chave(nome)));
  return nomes.every(Boolean) ? (nomes as Centro[]) : null;
}

function migrarCentros(centros: unknown, r: Resultado) {
  const atual = (centros ?? {}) as Record<string, unknown>;
  const grupos = GRUPOS.map((g) => lerGrupo(atual[g]));
  const textos = grupos.map((nomes) =>
    nomes ? CENTROS.filter((c) => nomes.includes(c)).join(', ') : null,
  );
  const repetidos = grupos.some(
    (nomes) => nomes && new Set(nomes).size !== nomes.length,
  );
  const convertido = Object.fromEntries(GRUPOS.map((g, i) => [g, textos[i]]));
  if (textos.includes(null) || repetidos || !centrosCompletos(convertido)) {
    r.pendencias.push({
      campo: 'centros_energeticos',
      valor: centros,
      motivo:
        'Centros com nome desconhecido, faltando ou repetidos: marque os 9 no formulário.',
    });
    return;
  }
  GRUPOS.forEach((g, i) => {
    if (atual[g] !== textos[i]) {
      r.mudancas[`centros_energeticos.${g}`] = textos[i];
    }
  });
}

function migrarDerivados(doc: Doc, r: Resultado) {
  const derivado = DERIVADOS_DO_TIPO_AURICO[doc.tipo_aurico as TipoAurico];
  if (!derivado) {
    r.pendencias.push({
      campo: 'tipo_aurico',
      valor: doc.tipo_aurico,
      motivo:
        'Tipo áurico fora da lista: assinatura e tema do não-ser não foram derivados.',
    });
    return;
  }
  if (doc.assinatura !== derivado.assinatura) {
    r.mudancas.assinatura = derivado.assinatura;
  }
  if (doc.tema_do_nao_ser !== derivado.tema_do_nao_ser) {
    r.mudancas.tema_do_nao_ser = derivado.tema_do_nao_ser;
  }
}

function migrarAutoridade(doc: Doc, r: Resultado) {
  const autoridade =
    typeof doc.autoridade === 'string'
      ? AUTORIDADE.get(chave(doc.autoridade))
      : undefined;
  if (!autoridade) {
    r.pendencias.push({
      campo: 'autoridade',
      valor: doc.autoridade,
      motivo: 'Autoridade não reconhecida.',
    });
  } else if (autoridade !== doc.autoridade) {
    r.mudancas.autoridade = autoridade;
  }
}

function migrarPerfil(doc: Doc, r: Resultado) {
  const perfil =
    typeof doc.perfil === 'string' ? doc.perfil.replace(/\s+/g, '') : '';
  if (!(PERFIS as readonly string[]).includes(perfil)) {
    r.pendencias.push({
      campo: 'perfil',
      valor: doc.perfil,
      motivo: 'Perfil fora da lista dos 12.',
    });
  } else if (perfil !== doc.perfil) {
    r.mudancas.perfil = perfil;
  }
}

/**
 * Canais: em produção alguns foram gravados como texto (`53-42: Nome`), que
 * vira `{ id, nome }`. O resto fora do formato só é relatado.
 */
function migrarCanais(doc: Doc, r: Resultado) {
  const canais = (doc.canais as unknown[] | undefined) ?? [];
  let mudou = false;
  let pendente = false;
  const novos = canais.map((canal, i) => {
    if (typeof canal === 'string') {
      const m = CANAL_TEXTO.exec(canal.trim());
      if (m) {
        mudou = true;
        return { id: m[1], nome: (m[2] ?? '').trim() };
      }
      pendente = true;
      r.pendencias.push({
        campo: `canais.${i}`,
        valor: canal,
        motivo: 'Canal em texto fora do formato "10-20: Nome".',
      });
      return canal;
    }
    const id = (canal as { id?: unknown } | null)?.id;
    if (typeof id !== 'string' || !CANAL.test(id)) {
      pendente = true;
      r.pendencias.push({
        campo: `canais.${i}.id`,
        valor: id,
        motivo: 'Canal fora do formato 10-20.',
      });
    }
    return canal;
  });
  if (mudou && !pendente) r.mudancas.canais = novos;
}

/** Ativações: portão em texto (`"49"`) vira número; fora de 1 a 64 é relatado. */
function migrarAtivacoes(doc: Doc, r: Resultado) {
  const ativacoes = (doc.ativacoes ?? {}) as Record<
    string,
    Record<string, unknown> | undefined
  >;
  for (const lado of ['personalidade', 'desenho']) {
    for (const planeta of ['sol', 'terra', 'lua']) {
      const valor = ativacoes[lado]?.[planeta];
      const numero =
        typeof valor === 'string' && PORTAO_TEXTO.test(valor.trim())
          ? Number(valor.trim())
          : valor;
      if (ehInteiroEntre(numero, 1, 64)) {
        if (numero !== valor) {
          r.mudancas[`ativacoes.${lado}.${planeta}`] = numero;
        }
      } else {
        r.pendencias.push({
          campo: `ativacoes.${lado}.${planeta}`,
          valor,
          motivo: 'Ativação fora de 1 a 64.',
        });
      }
    }
  }
}

function migrarPortoes(doc: Doc, r: Resultado) {
  const portoes = (doc.encarnacao as { portoes?: unknown } | undefined)
    ?.portoes;
  const m = typeof portoes === 'string' ? PORTOES.exec(portoes.trim()) : null;
  if (!m) {
    r.pendencias.push({
      campo: 'encarnacao.portoes',
      valor: portoes,
      motivo: 'Portões fora do formato 4/49 - 23/43.',
    });
    return;
  }
  const normal = `${m[1]}/${m[2]} - ${m[3]}/${m[4]}`;
  if (normal !== portoes) r.mudancas['encarnacao.portoes'] = normal;
}

/** Converte um documento de `human-design` para as regras da spec 011. */
export function migrarDesenhoHumano(doc: Doc): Resultado {
  const r = novoResultado();
  migrarDerivados(doc, r);
  migrarAutoridade(doc, r);
  migrarPerfil(doc, r);
  migrarCentros(doc.centros_energeticos, r);
  migrarCanais(doc, r);
  migrarAtivacoes(doc, r);
  migrarPortoes(doc, r);
  return r;
}
