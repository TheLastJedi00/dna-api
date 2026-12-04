import {
  AUTORIDADES,
  TipoAurico,
} from '../../human-design/human-design.constants';
import { Centro, CENTRO_DO_PORTAO } from './bodygraph';

type Autoridade = (typeof AUTORIDADES)[number];

const MOTORES: Centro[] = ['Coração', 'Sacral', 'Plexo Solar', 'Raiz'];

/** Há caminho de canais definidos ligando os dois centros? */
function ligados(canais: [number, number][], de: Centro, ate: Centro) {
  const vizinhos = new Map<Centro, Centro[]>();
  for (const [a, b] of canais) {
    const [ca, cb] = [CENTRO_DO_PORTAO[a], CENTRO_DO_PORTAO[b]];
    vizinhos.set(ca, [...(vizinhos.get(ca) ?? []), cb]);
    vizinhos.set(cb, [...(vizinhos.get(cb) ?? []), ca]);
  }
  const vistos = new Set<Centro>([de]);
  const fila: Centro[] = [de];
  while (fila.length > 0) {
    const atual = fila.shift()!;
    if (atual === ate) return true;
    for (const proximo of vizinhos.get(atual) ?? []) {
      if (!vistos.has(proximo)) {
        vistos.add(proximo);
        fila.push(proximo);
      }
    }
  }
  return false;
}

const motorNaGarganta = (canais: [number, number][], motores: Centro[]) =>
  motores.some((m) => ligados(canais, m, 'Garganta'));

export function tipoAuricoDe(
  definidos: Set<Centro>,
  canais: [number, number][],
): TipoAurico {
  if (definidos.size === 0) return 'Refletora';
  if (definidos.has('Sacral')) {
    return motorNaGarganta(canais, MOTORES)
      ? 'Geradora Manifestante'
      : 'Geradora';
  }
  return motorNaGarganta(canais, ['Coração', 'Plexo Solar', 'Raiz'])
    ? 'Manifestadora'
    : 'Projetora';
}

/** Autoridade interior, na ordem de precedência do Desenho Humano. */
export function autoridadeDe(
  tipo: TipoAurico,
  definidos: Set<Centro>,
  canais: [number, number][],
): Autoridade {
  if (tipo === 'Refletora') return 'Lunar';
  if (definidos.has('Plexo Solar')) return 'Emocional';
  if (definidos.has('Sacral')) return 'Sacral';
  if (definidos.has('Baço')) return 'Esplênica';
  if (definidos.has('Coração')) return 'Ego';
  if (definidos.has('G') && ligados(canais, 'G', 'Garganta')) {
    return 'Autoprojetada';
  }
  return 'Mental';
}

/** Linha do Sol da Personalidade / linha do Sol do Desenho. */
export function perfilDe(linhaPersonalidade: number, linhaDesenho: number) {
  return `${linhaPersonalidade}/${linhaDesenho}`;
}
