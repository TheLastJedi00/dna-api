import {
  computeActivations,
  computeHouses,
  FhdAtivacao,
  jdUtcFromDate,
} from 'free-human-design';
import {
  Casas,
  Coordenadas,
  Corpo,
  Efemerides,
  normalizar,
  Posicoes,
} from './efemerides';

const NOMES: Record<string, Corpo> = {
  sun: 'sol',
  earth: 'terra',
  moon: 'lua',
  north_node: 'nodo_norte',
  south_node: 'nodo_sul',
  mercury: 'mercurio',
  venus: 'venus',
  mars: 'marte',
  jupiter: 'jupiter',
  saturn: 'saturno',
  uranus: 'urano',
  neptune: 'netuno',
  pluto: 'plutao',
};

function posicoesDe(ativacoes: FhdAtivacao[]): Posicoes {
  const posicoes = {} as Posicoes;
  for (const { body, longitude } of ativacoes) {
    posicoes[NOMES[body]] = normalizar(longitude);
  }
  return posicoes;
}

/**
 * Adaptador da `free-human-design` (MIT), escolhida na Fase 3 da spec 012.
 * Efemérides do `astronomia` (VSOP87, MIT) e Nodo Norte verdadeiro. O backend
 * opcional da Swiss Ephemeris (AGPL) só liga com `EPHE_BACKEND=swisseph` e o
 * pacote nativo instalado; aqui nenhum dos dois existe.
 */
export class EfemeridesFreeHumanDesign implements Efemerides {
  readonly versao = 'free-human-design@2.0.0/astronomia';

  posicoes(instante: Date): Posicoes {
    return posicoesDe(computeActivations({ birthUtc: instante }).personality);
  }

  posicoesDoDesenho(instante: Date): Posicoes {
    return posicoesDe(computeActivations({ birthUtc: instante }).design);
  }

  casas(instante: Date, local: Coordenadas): Casas {
    const { cusps, system } = computeHouses({
      jdUT: jdUtcFromDate(instante),
      lat: local.latitude,
      lng: local.longitude,
      system: 'placidus',
    });
    if (system !== 'placidus') {
      // Perto dos polos o Placidus não existe; no Brasil não acontece.
      throw new Error(`Casas Placidus indisponíveis (${system}).`);
    }
    const cuspides = [...cusps]
      .sort((a, b) => a.house - b.house)
      .map((c) => normalizar(c.longitude));
    return { cuspides, ascendente: cuspides[0], meioDoCeu: cuspides[9] };
  }
}
