/**
 * Repopula os pilares para as listas e faixas da spec 011 (Desenho Humano,
 * Numerologia e Astrologia). A lógica de conversão está em
 * src/migration/pillars-011 e é testada com Jest.
 *
 * Uso (a partir de api/):
 *   npx ts-node scripts/migrate-pillars-011.ts [--key <service-account.json>]          # simulação
 *   npx ts-node scripts/migrate-pillars-011.ts --apply [--key <service-account.json>]  # grava
 *
 * Sem --key, usa FIREBASE_SERVICE_ACCOUNT_JSON (base64), como a API.
 *
 * - simulação por padrão: só lê e mostra o relatório
 * - --apply: salva um backup JSON das três coleções antes de gravar e faz
 *   `update` só nos campos que mudam
 * - idempotente: rodar de novo depois do --apply não muda nada
 * - valor sem conversão segura fica intacto e aparece como pendência
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import * as admin from 'firebase-admin';
import { migrarAstrologia } from '../src/migration/pillars-011/astrology';
import { migrarDesenhoHumano } from '../src/migration/pillars-011/human-design';
import { migrarNumerologia } from '../src/migration/pillars-011/numerology';
import { Resultado } from '../src/migration/pillars-011/resultado';

const COLECOES = ['human-design', 'numerology', 'astrology'] as const;
type Colecao = (typeof COLECOES)[number];

function parseArgs(argv: string[]) {
  const keyIndex = argv.indexOf('--key');
  return {
    apply: argv.includes('--apply'),
    keyPath: keyIndex >= 0 ? argv[keyIndex + 1] : undefined,
  };
}

function initFirebase(keyPath?: string) {
  let serviceAccount: admin.ServiceAccount;
  if (keyPath) {
    serviceAccount = JSON.parse(
      readFileSync(keyPath, 'utf-8'),
    ) as admin.ServiceAccount;
  } else {
    const base64 = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!base64) {
      throw new Error(
        'Informe --key <arquivo> ou FIREBASE_SERVICE_ACCOUNT_JSON.',
      );
    }
    serviceAccount = JSON.parse(
      Buffer.from(base64, 'base64').toString('utf-8'),
    ) as admin.ServiceAccount;
  }
  const app = admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  const raw = serviceAccount as { project_id?: string; projectId?: string };
  return {
    app,
    projectId: raw.project_id ?? raw.projectId ?? '(desconhecido)',
  };
}

const mostrar = (valor: unknown) => JSON.stringify(valor) ?? 'undefined';

/** Valor atual de um caminho com ponto, para o "antes → depois". */
function ler(doc: Record<string, unknown>, caminho: string): unknown {
  return caminho
    .split('.')
    .reduce<unknown>(
      (atual, parte) => (atual as Record<string, unknown> | undefined)?.[parte],
      doc,
    );
}

async function main() {
  const { apply, keyPath } = parseArgs(process.argv.slice(2));
  const { app, projectId } = initFirebase(keyPath);
  const db = admin.firestore(app);

  console.log(`Projeto: ${projectId}`);
  console.log(
    `Modo: ${apply ? 'APLICAR (grava)' : 'SIMULAÇÃO (nada será gravado)'}`,
  );

  const nascimentos = new Map<string, string | undefined>();
  (await db.collection('users').get()).forEach((u) =>
    nascimentos.set(u.id, (u.data() as { birthDate?: string }).birthDate),
  );

  const backup: Record<string, Record<string, unknown>> = {};
  const planos: {
    colecao: Colecao;
    id: string;
    resultado: Resultado;
  }[] = [];
  const totais = new Map<
    Colecao,
    { lidos: number; migrar: number; pendentes: number }
  >();

  for (const colecao of COLECOES) {
    const snap = await db.collection(colecao).get();
    backup[colecao] = {};
    const total = { lidos: snap.size, migrar: 0, pendentes: 0 };
    totais.set(colecao, total);

    console.log(`\n=== ${colecao} (${snap.size} documentos)`);
    for (const d of snap.docs) {
      const data = d.data();
      backup[colecao][d.id] = data;
      const resultado =
        colecao === 'human-design'
          ? migrarDesenhoHumano(data)
          : colecao === 'numerology'
            ? migrarNumerologia(data, nascimentos.get(data.userId as string))
            : migrarAstrologia(data);

      const mudancas = Object.entries(resultado.mudancas);
      if (mudancas.length === 0 && resultado.pendencias.length === 0) continue;

      console.log(`\n- ${d.id} (userId ${String(data.userId)})`);
      for (const [campo, novo] of mudancas) {
        console.log(
          `    ${campo}: ${mostrar(ler(data, campo))} → ${mostrar(novo)}`,
        );
      }
      for (const p of resultado.pendencias) {
        console.log(
          `    PENDÊNCIA ${p.campo} = ${mostrar(p.valor)}: ${p.motivo}`,
        );
      }
      if (mudancas.length > 0) {
        total.migrar += 1;
        planos.push({ colecao, id: d.id, resultado });
      }
      if (resultado.pendencias.length > 0) total.pendentes += 1;
    }
  }

  console.log('\n=== Resumo');
  for (const [colecao, t] of totais) {
    console.log(
      `${colecao}: ${t.lidos} lidos, ${t.migrar} a migrar, ${t.lidos - t.migrar} sem mudança, ${t.pendentes} com pendência`,
    );
  }

  if (!apply || planos.length === 0) return;

  const arquivo = join(__dirname, `backup-pillars-011-${Date.now()}.json`);
  writeFileSync(arquivo, JSON.stringify(backup, null, 2));
  console.log(`\nBackup: ${arquivo}`);

  let gravados = 0;
  for (const { colecao, id, resultado } of planos) {
    await db.collection(colecao).doc(id).update(resultado.mudancas);
    gravados += 1;
  }
  console.log(`Documentos atualizados: ${gravados}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
