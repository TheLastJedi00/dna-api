import { CreateNumerologyDto } from '../../numerology/dto/create-numerology.dto';
import { anoPessoal, extrasDoNome, hojeEmBrasilia } from './extras';
import { numerosFavoraveis } from './favoraveis';
import { perfilNumerologico } from './perfil';
import { periodosNumerologicos } from './periodos';

/**
 * Numerologia completa a partir do nome e da data de nascimento (`aaaa-mm-dd`),
 * na forma do `CreateNumerologyDto` da spec 011. Igual ao NumWeb
 * (spec 012, Estratégia 4).
 */
export function calcularNumerologia(
  userId: string,
  nome: string,
  data: string,
  hoje = hojeEmBrasilia(),
): CreateNumerologyDto {
  const { ciclos_de_vida, desafios, momentos_decisivos } =
    periodosNumerologicos(data);
  const { respostas_subconscientes, tendencias_ocultas } = extrasDoNome(nome);
  return {
    userId,
    perfil: perfilNumerologico(nome, data),
    ciclos_de_vida,
    desafios,
    momentos_decisivos,
    ano_pessoal: anoPessoal(data, hoje),
    extras: {
      tendencias_ocultas,
      respostas_subconscientes,
      numeros_favoraveis: numerosFavoraveis(data),
    },
  };
}
