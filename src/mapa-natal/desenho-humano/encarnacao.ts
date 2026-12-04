import {
  CRUZES,
  PORTOES_DO_QUARTO,
  QUARTOS_DE_CRUZ,
} from '../../human-design/human-design.constants';

type SolETerra = { sol: number; terra: number };

const ANGULO = {
  direito: { angulo: 'Ângulo Direito', grupo_de_destino: 'Pessoal', coluna: 0 },
  justa: {
    angulo: 'Justa Posição',
    grupo_de_destino: 'Justa Posição',
    coluna: 1,
  },
  esquerdo: {
    angulo: 'Ângulo Esquerdo',
    grupo_de_destino: 'Transpessoal',
    coluna: 2,
  },
} as const;

function anguloDoPerfil(perfil: string) {
  if (perfil === '4/1') return ANGULO.justa;
  return ['5/1', '5/2', '6/2', '6/3'].includes(perfil)
    ? ANGULO.esquerdo
    : ANGULO.direito;
}

/** Índice do quarto (0–3) do portão. */
function quartoDo(portao: number): number {
  return QUARTOS_DE_CRUZ.findIndex((q) =>
    PORTOES_DO_QUARTO[q].includes(portao),
  );
}

/**
 * Cruz de encarnação pelo Sol da Personalidade e o perfil (spec 012,
 * Estratégia 9, decisão 10). Ângulo direito: + número do quarto (1 a 4).
 * Justa posição: sem número. Ângulo esquerdo: 1 se o portão está no quarto que
 * vem primeiro na roda (1 ou 2), 2 se está no oposto (3 ou 4).
 */
export function encarnacaoDe(
  personalidade: SolETerra,
  desenho: SolETerra,
  perfil: string,
) {
  const angulo = anguloDoPerfil(perfil);
  const quarto = quartoDo(personalidade.sol);
  const nome = CRUZES[personalidade.sol]?.[angulo.coluna];
  const numero =
    angulo === ANGULO.direito
      ? ` ${quarto + 1}`
      : angulo === ANGULO.esquerdo
        ? quarto < 2
          ? ' 1'
          : ' 2'
        : '';
  return {
    portoes: `${personalidade.sol}/${personalidade.terra} - ${desenho.sol}/${desenho.terra}`,
    angulo: angulo.angulo,
    grupo_de_destino: angulo.grupo_de_destino,
    quarto_de_cruz: QUARTOS_DE_CRUZ[quarto],
    cruz: `Cruz ${nome}${numero}`,
  };
}
