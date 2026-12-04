import { CreateHumanDesignDto } from '../../human-design/dto/create-human-design.dto';
import {
  CANAIS,
  CARACTERISTICAS_DO_TIPO_AURICO,
  DERIVADOS_DO_TIPO_AURICO,
} from '../../human-design/human-design.constants';
import { Efemerides } from '../efemerides';
import {
  ativacoesDe,
  canaisDefinidos,
  centrosDefinidos,
  gruposDeCentros,
  portoesAtivados,
} from './bodygraph';
import { encarnacaoDe } from './encarnacao';
import { autoridadeDe, perfilDe, tipoAuricoDe } from './tipo';

/**
 * Desenho Humano completo a partir do instante UTC do nascimento, na forma do
 * `CreateHumanDesignDto` da spec 011 (spec 012, Estratégia 1).
 */
export function calcularDesenhoHumano(
  userId: string,
  instante: Date,
  efemerides: Efemerides,
): CreateHumanDesignDto {
  const p = ativacoesDe(efemerides.posicoes(instante));
  const d = ativacoesDe(efemerides.posicoesDoDesenho(instante));
  const portoes = portoesAtivados(p, d);
  const canais = canaisDefinidos(portoes);
  const definidos = centrosDefinidos(canais);
  const tipo_aurico = tipoAuricoDe(definidos, canais);
  const perfil = perfilDe(p.sol.linha, d.sol.linha);
  return {
    userId,
    tipo_aurico,
    ...CARACTERISTICAS_DO_TIPO_AURICO[tipo_aurico],
    ...DERIVADOS_DO_TIPO_AURICO[tipo_aurico],
    autoridade: autoridadeDe(tipo_aurico, definidos, canais),
    perfil,
    centros_energeticos: gruposDeCentros(portoes, definidos),
    canais: canais.map(([a, b]) => ({
      id: `${a}-${b}`,
      nome: CANAIS[`${a}-${b}`],
    })),
    ativacoes: {
      personalidade: {
        sol: p.sol.portao,
        terra: p.terra.portao,
        lua: p.lua.portao,
      },
      desenho: { sol: d.sol.portao, terra: d.terra.portao, lua: d.lua.portao },
    },
    encarnacao: encarnacaoDe(
      { sol: p.sol.portao, terra: p.terra.portao },
      { sol: d.sol.portao, terra: d.terra.portao },
      perfil,
    ),
  };
}
