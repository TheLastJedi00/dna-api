/**
 * Calibração dos pilares (spec 012, Estratégia 4): para cada usuário com pilar
 * preenchido à mão, calcula o pilar e compara campo a campo. SÓ LEITURA.
 *
 * Uso (a partir de api/):
 *   npx ts-node scripts/calibrar-pilares-012.ts --key <service-account.json>
 *   npx ts-node scripts/calibrar-pilares-012.ts --projeto <id>   # credenciais padrão do Google
 *
 * Sem --key nem --projeto, usa FIREBASE_SERVICE_ACCOUNT_JSON (base64), como a API.
 * O relatório sai em scripts/calibracao-012-<projeto>-<data>.md (ignorado pelo
 * git: tem dados reais). No terminal só aparecem as contagens.
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import * as admin from 'firebase-admin';
import {
  achatar,
  Campos,
  comparar,
  Comparacao,
  resumir,
} from '../src/mapa-natal/calibracao';
import { Efemerides } from '../src/mapa-natal/efemerides';
import { EfemeridesFreeHumanDesign } from '../src/mapa-natal/efemerides-free-human-design';
import { instanteUtc, localDoNascimento } from '../src/mapa-natal/momento';
import { casaDe, portaoELinha, signoDe } from '../src/mapa-natal/roda';

const COLECOES = ['human-design', 'astrology'] as const;
type Colecao = (typeof COLECOES)[number];

interface Usuario {
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  birthPlaceIbge?: number;
}

function initFirebase(keyPath?: string, projetoAdc?: string) {
  if (projetoAdc) {
    // Credenciais padrão do Google (ex.: login do gcloud ou da CLI do Firebase
    // apontado em GOOGLE_APPLICATION_CREDENTIALS): nenhuma chave no disco.
    const app = admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: projetoAdc,
    });
    return { db: admin.firestore(app), projeto: projetoAdc };
  }
  const json = keyPath
    ? readFileSync(keyPath, 'utf-8')
    : Buffer.from(
        process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '',
        'base64',
      ).toString('utf-8');
  if (!json) {
    throw new Error(
      'Informe --key <arquivo>, --projeto <id> ou FIREBASE_SERVICE_ACCOUNT_JSON.',
    );
  }
  const conta = JSON.parse(json) as admin.ServiceAccount & {
    project_id?: string;
  };
  const app = admin.initializeApp({ credential: admin.credential.cert(conta) });
  return { db: admin.firestore(app), projeto: conta.project_id ?? 'projeto' };
}

/** O que dá para calcular de cada pilar. Ampliado na Fase 4. */
function calcular(
  usuario: Usuario,
  efemerides: Efemerides,
): Record<Colecao, Campos> | string {
  const local = localDoNascimento(usuario);
  if (!local) return 'município não encontrado';
  if (!usuario.birthDate || !usuario.birthTime) return 'sem data ou hora';
  const instante = instanteUtc(
    usuario.birthDate,
    usuario.birthTime,
    local.fuso,
  );
  const p = efemerides.posicoes(instante);
  const d = efemerides.posicoesDoDesenho(instante);
  const casas = efemerides.casas(instante, local);
  const portao = (longitude: number) => portaoELinha(longitude).portao;
  return {
    'human-design': {
      'ativacoes.personalidade.sol': portao(p.sol),
      'ativacoes.personalidade.terra': portao(p.terra),
      'ativacoes.personalidade.lua': portao(p.lua),
      'ativacoes.desenho.sol': portao(d.sol),
      'ativacoes.desenho.terra': portao(d.terra),
      'ativacoes.desenho.lua': portao(d.lua),
    },
    astrology: {
      'triadeAstrologica.sol.signo': signoDe(p.sol),
      'triadeAstrologica.sol.casaAstrologica': casaDe(p.sol, casas.cuspides),
      'triadeAstrologica.ascendente.signo': signoDe(casas.ascendente),
      'triadeAstrologica.lua.signo': signoDe(p.lua),
      'triadeAstrologica.lua.casaAstrologica': casaDe(p.lua, casas.cuspides),
      'meioDoCeu.signo': signoDe(casas.meioDoCeu),
      'dinheiro.signo': signoDe(casas.cuspides[1]),
      'comunicacao.signo': signoDe(casas.cuspides[2]),
    },
  };
}

const mostrar = (valor: unknown) => JSON.stringify(valor) ?? '—';

async function main() {
  const argv = process.argv.slice(2);
  const valor = (opcao: string) => {
    const i = argv.indexOf(opcao);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const { db, projeto } = initFirebase(valor('--key'), valor('--projeto'));
  const efemerides = new EfemeridesFreeHumanDesign();

  const linhas: string[] = [
    `# Calibração 012 — ${projeto}`,
    '',
    `Gerado em ${new Date().toISOString()} com ${efemerides.versao}.`,
    '',
  ];
  const todas: Record<Colecao, Comparacao[]> = {
    'human-design': [],
    astrology: [],
  };
  const semCalculo: string[] = [];

  for (const colecao of COLECOES) {
    const docs = (await db.collection(colecao).get()).docs;
    for (const doc of docs) {
      const pilar = doc.data();
      if (pilar.origem === 'automatico') continue; // só o que foi feito à mão
      const userId = String(pilar.userId);
      const usuario: Usuario | undefined = (
        await db.collection('users').doc(userId).get()
      ).data();
      const calculado = usuario ? calcular(usuario, efemerides) : 'sem usuário';
      if (typeof calculado === 'string') {
        semCalculo.push(`- ${colecao} de ${userId}: ${calculado}`);
        continue;
      }
      const comparacoes = comparar(achatar(pilar), calculado[colecao]);
      todas[colecao].push(...comparacoes);
      const erradas = comparacoes.filter((c) => !c.igual);
      if (erradas.length > 0) {
        linhas.push(`### ${colecao} — usuário ${userId}`, '');
        linhas.push(
          `Nascimento: ${usuario?.birthDate} ${usuario?.birthTime}, ${usuario?.birthPlace}`,
          '',
        );
        for (const c of erradas) {
          linhas.push(
            `- \`${c.campo}\`: gravado ${mostrar(c.esperado)}, calculado ${mostrar(c.calculado)}`,
          );
        }
        linhas.push('');
      }
    }
  }

  const resumo: string[] = ['## Acerto por campo', ''];
  for (const colecao of COLECOES) {
    resumo.push(
      `### ${colecao}`,
      '',
      '| Campo | Acertos | % |',
      '|---|---|---|',
    );
    for (const { campo, total, acertos } of resumir(todas[colecao])) {
      resumo.push(
        `| \`${campo}\` | ${acertos}/${total} | ${Math.round((100 * acertos) / total)}% |`,
      );
    }
    resumo.push('');
  }
  if (semCalculo.length > 0) {
    resumo.push('## Sem cálculo', '', ...semCalculo, '');
  }

  const arquivo = join(
    __dirname,
    `calibracao-012-${projeto}-${new Date().toISOString().slice(0, 10)}.md`,
  );
  writeFileSync(
    arquivo,
    [
      ...linhas.slice(0, 4),
      ...resumo,
      '## Divergências',
      '',
      ...linhas.slice(4),
    ].join('\n'),
  );
  for (const colecao of COLECOES) {
    const c = todas[colecao];
    console.log(
      `${colecao}: ${c.filter((x) => x.igual).length}/${c.length} campos iguais`,
    );
  }
  console.log(
    `${semCalculo.length} pilares sem cálculo. Relatório: ${arquivo}`,
  );
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
