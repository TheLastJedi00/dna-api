import { Efemerides } from '../../mapa-natal/efemerides';
import { preencherPilares, UsuarioDoMapa } from '../../mapa-natal/preencher';

type Elementos = { fogo: number; terra: number; ar: number; agua: number };

/** Elementos ausentes ou todos zerados: o preenchimento antigo da 012. */
export function elementosEmBranco(elementos?: Partial<Elementos>): boolean {
  return !elementos || Object.values(elementos).every((v) => !v);
}

/**
 * Elementos de uma Astrologia já gravada, pela regra do astro.com (decisão 12
 * revista). `null`: já preenchidos, nada a fazer. `motivo`: não dá para
 * calcular (fica como está).
 */
export function planejarElementos(
  astrologia: { elementos?: Partial<Elementos> },
  usuario: UsuarioDoMapa | undefined,
  efemerides: Efemerides,
): { elementos: Elementos } | { motivo: string } | null {
  if (!elementosEmBranco(astrologia.elementos)) return null;
  if (!usuario) return { motivo: 'usuário não encontrado' };
  const calculo = preencherPilares(usuario, efemerides).astrology;
  return 'motivo' in calculo
    ? { motivo: calculo.motivo }
    : { elementos: calculo.dto.elementos };
}
