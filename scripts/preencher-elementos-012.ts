/**
 * Preenche os elementos da Astrologia que ficaram em branco (todos zerados)
 * pela regra do astro.com: 10 planetas, Nodo, Quíron, Ascendente e MC (spec
 * 012, decisão 12 revista). A lógica está em src/migration/elementos-012 e é
 * testada com Jest.
 *
 * Uso (a partir de api/):
 *   npx ts-node --transpile-only scripts/preencher-elementos-012.ts --key <service-account.json>          # simulação
 *   npx ts-node --transpile-only scripts/preencher-elementos-012.ts --key <service-account.json> --apply  # grava
 *
 * - simulação por padrão: só lê e mostra o relatório
 * - --apply: salva um backup JSON da coleção `astrology` e grava só `elementos`
 * - não mexe em elementos já preenchidos, nem no selo de revisão
 * - idempotente: rodar de novo depois do --apply não muda nada
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';
import * as admin from 'firebase-admin';
import { EfemeridesFreeHumanDesign } from '../src/mapa-natal/efemerides-free-human-design';
import { UsuarioDoMapa } from '../src/mapa-natal/preencher';
import { planejarElementos } from '../src/migration/elementos-012/elementos';

function parseArgs(argv: string[]) {
  const keyIndex = argv.indexOf('--key');
  return {
    apply: argv.includes('--apply'),
    keyPath: keyIndex >= 0 ? argv[keyIndex + 1] : undefined,
  };
}

function initFirebase(keyPath?: string) {
  const json = keyPath
    ? readFileSync(keyPath, 'utf-8')
    : process.env.FIREBASE_SERVICE_ACCOUNT_JSON
      ? Buffer.from(
          process.env.FIREBASE_SERVICE_ACCOUNT_JSON,
          'base64',
        ).toString('utf-8')
      : undefined;
  if (!json) {
    throw new Error(
      'Informe --key <arquivo> ou FIREBASE_SERVICE_ACCOUNT_JSON.',
    );
  }
  const conta = JSON.parse(json) as admin.ServiceAccount & {
    project_id?: string;
  };
  const app = admin.initializeApp({ credential: admin.credential.cert(conta) });
  return { db: admin.firestore(app), projeto: conta.project_id ?? '?' };
}

async function main() {
  const { apply, keyPath } = parseArgs(process.argv.slice(2));
  const { db, projeto } = initFirebase(keyPath);
  console.log(`Projeto: ${projeto}`);
  console.log(
    `Modo: ${apply ? 'APLICAR (grava)' : 'SIMULAÇÃO (nada será gravado)'}`,
  );

  const usuarios = new Map<string, UsuarioDoMapa>();
  (await db.collection('users').get()).forEach((u) =>
    usuarios.set(u.id, { ...(u.data() as UsuarioDoMapa), id: u.id }),
  );

  const efemerides = new EfemeridesFreeHumanDesign();
  const snap = await db.collection('astrology').get();
  const backup: Record<string, unknown> = {};
  const planos: { id: string; elementos: object }[] = [];
  let jaPreenchidos = 0;
  let semCalculo = 0;

  for (const d of snap.docs) {
    const data = d.data();
    backup[d.id] = data;
    const plano = planejarElementos(
      data,
      usuarios.get(data.userId as string),
      efemerides,
    );
    if (plano === null) {
      jaPreenchidos += 1;
    } else if ('motivo' in plano) {
      semCalculo += 1;
      console.log(`- ${d.id}: em branco, não calculado (${plano.motivo})`);
    } else {
      planos.push({ id: d.id, elementos: plano.elementos });
      console.log(
        `- ${d.id} [${String(data.revisao ?? 'manual')}]: ${JSON.stringify(plano.elementos)}`,
      );
    }
  }

  console.log(
    `\nastrology: ${snap.size} lidos, ${planos.length} a preencher, ${jaPreenchidos} já preenchidos, ${semCalculo} em branco sem dados para calcular`,
  );
  if (!apply || planos.length === 0) return;

  const arquivo = join(__dirname, `backup-astrology-012-${Date.now()}.json`);
  writeFileSync(arquivo, JSON.stringify(backup, null, 2));
  console.log(`Backup: ${arquivo}`);
  for (const { id, elementos } of planos) {
    await db.collection('astrology').doc(id).update({ elementos });
  }
  console.log(`Documentos atualizados: ${planos.length}`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
