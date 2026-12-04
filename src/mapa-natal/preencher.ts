import { CreateAstrologyDto } from '../astrology/dto/create-astrology.dto';
import { CreateHumanDesignDto } from '../human-design/dto/create-human-design.dto';
import { CreateNumerologyDto } from '../numerology/dto/create-numerology.dto';
import { calcularAstrologia } from './astrologia/astrologia';
import { calcularDesenhoHumano } from './desenho-humano/desenho-humano';
import { Efemerides } from './efemerides';
import { instanteUtc, localDoNascimento } from './momento';
import { calcularNumerologia } from './numerologia/numerologia';
import { hojeEmBrasilia } from './numerologia/extras';

/** Versão das regras de cálculo; mudar quando uma regra mudar. */
export const VERSAO_DAS_REGRAS = 'regras-012@2';

export const MENSAGEM_SEM_CIDADE =
  'Escolha a cidade de nascimento na lista para preencher automaticamente.';

export const PILARES = ['human-design', 'numerology', 'astrology'] as const;
export type Pilar = (typeof PILARES)[number];

export interface UsuarioDoMapa {
  id: string;
  fullName?: string;
  birthDate?: string;
  birthTime?: string;
  birthPlace?: string;
  birthPlaceIbge?: number;
}

export type Calculo<T> = { dto: T; calculadoCom: string } | { motivo: string };

export interface PilaresCalculados {
  'human-design': Calculo<CreateHumanDesignDto>;
  numerology: Calculo<CreateNumerologyDto>;
  astrology: Calculo<CreateAstrologyDto>;
}

/**
 * Os três pilares a partir do cadastro (spec 012, Estratégias 1 e 5). Pilar
 * que não pode ser calculado volta com o motivo, sem lançar.
 */
export function preencherPilares(
  usuario: UsuarioDoMapa,
  efemerides: Efemerides,
  hoje = hojeEmBrasilia(),
): PilaresCalculados {
  if (!usuario.birthDate) {
    const motivo = 'Informe a data de nascimento.';
    return {
      'human-design': { motivo },
      numerology: { motivo },
      astrology: { motivo },
    };
  }
  const numerology = {
    dto: calcularNumerologia(
      usuario.id,
      usuario.fullName ?? '',
      usuario.birthDate,
      hoje,
    ),
    calculadoCom: VERSAO_DAS_REGRAS,
  };
  const local = localDoNascimento(usuario);
  if (!usuario.birthTime || !local) {
    const motivo = usuario.birthTime
      ? MENSAGEM_SEM_CIDADE
      : 'Informe a hora de nascimento.';
    return {
      'human-design': { motivo },
      numerology,
      astrology: { motivo },
    };
  }
  const instante = instanteUtc(
    usuario.birthDate,
    usuario.birthTime,
    local.fuso,
  );
  const calculadoCom = `${VERSAO_DAS_REGRAS} + ${efemerides.versao}`;
  return {
    'human-design': {
      dto: calcularDesenhoHumano(usuario.id, instante, efemerides),
      calculadoCom,
    },
    numerology,
    astrology: {
      dto: calcularAstrologia(usuario.id, instante, local, efemerides),
      calculadoCom,
    },
  };
}
