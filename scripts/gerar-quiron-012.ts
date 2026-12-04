/**
 * Gera `src/mapa-natal/astrologia/quiron.dados.ts`: longitude eclíptica
 * geocêntrica aparente de Quíron (2060 Chiron), de 5 em 5 dias, de 1900 a 2060.
 *
 * Fonte: JPL Horizons (NASA), dado público. Nenhuma biblioteca aberta calcula
 * Quíron sem a Swiss Ephemeris (AGPL); a tabela evita a dependência. Conferido
 * contra o astro.com (Swiss Ephemeris), a referência da Analista.
 *
 * Uso: npx ts-node --transpile-only scripts/gerar-quiron-012.ts
 */
import { writeFileSync } from 'fs';
import { join } from 'path';

const INICIO = '1900-01-01';
const FIM = '2060-12-31';
const PASSO_DIAS = 5;
/** Trechos de 2.920 dias (múltiplo do passo), para caber numa consulta. */
const DIAS_POR_TRECHO = 2_920;
const dia = (iso: string, mais: number) =>
  new Date(Date.parse(iso) + mais * 86_400_000).toISOString().slice(0, 10);
const TRECHOS: [string, string][] = [];
for (let d = 0; dia(INICIO, d) < FIM; d += DIAS_POR_TRECHO) {
  const fim = dia(INICIO, d + DIAS_POR_TRECHO);
  TRECHOS.push([dia(INICIO, d), fim < FIM ? fim : FIM]);
}

async function trecho(inicio: string, fim: string): Promise<number[]> {
  const params = new URLSearchParams({
    format: 'text',
    COMMAND: "'2060'",
    OBJ_DATA: 'NO',
    MAKE_EPHEM: 'YES',
    EPHEM_TYPE: 'OBSERVER',
    CENTER: "'500@399'",
    START_TIME: `'${inicio}'`,
    STOP_TIME: `'${fim}'`,
    STEP_SIZE: `'${PASSO_DIAS}d'`,
    QUANTITIES: "'31'",
  });
  const resposta = await fetch(
    `https://ssd.jpl.nasa.gov/api/horizons.api?${params.toString()}`,
  );
  const texto = await resposta.text();
  const tabela = texto.split('$$SOE')[1]?.split('$$EOE')[0];
  if (!tabela) throw new Error(`Horizons sem tabela para ${inicio}–${fim}`);
  return tabela
    .trim()
    .split('\n')
    .map((linha) => Number(linha.trim().split(/\s+/)[2]));
}

async function main() {
  const valores: number[] = [];
  for (const [inicio, fim] of TRECHOS) {
    const parte = await trecho(inicio, fim);
    // O fim de um trecho é o início do próximo: não repetir.
    valores.push(...(valores.length ? parte.slice(1) : parte));
  }
  const esperados =
    (Date.parse(FIM) - Date.parse(INICIO)) / 86_400_000 / PASSO_DIAS + 1;
  if (valores.length !== Math.floor(esperados) || valores.some(isNaN)) {
    throw new Error(
      `Esperava ${Math.floor(esperados)} valores, veio ${valores.length}`,
    );
  }
  const linhas: string[] = [];
  for (let i = 0; i < valores.length; i += 12) {
    linhas.push(
      '  ' +
        valores
          .slice(i, i + 12)
          .map((v) => Math.round(v * 1e4))
          .join(', ') +
        ',',
    );
  }
  const arquivo = `/* eslint-disable */
// Gerado por scripts/gerar-quiron-012.ts a partir do JPL Horizons (NASA).
// Não editar à mão.

/** Primeira data da tabela, 0h UT. */
export const QUIRON_INICIO = Date.UTC(${INICIO.split('-')
    .map(Number)
    .map((n, i) => (i === 1 ? n - 1 : n))
    .join(', ')});
/** Dias entre dois valores. */
export const QUIRON_PASSO_DIAS = ${PASSO_DIAS};
/** Longitude geocêntrica aparente de Quíron, em décimos de milésimo de grau. */
export const QUIRON_LONGITUDES: readonly number[] = [
${linhas.join('\n')}
];
`;
  writeFileSync(
    join(__dirname, '..', 'src', 'mapa-natal', 'astrologia', 'quiron.dados.ts'),
    arquivo,
  );
  console.log(`${valores.length} valores gravados`);
}

void main();
