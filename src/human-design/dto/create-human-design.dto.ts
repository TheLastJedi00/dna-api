import {
  IsArray,
  IsIn,
  IsInt,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  ANGULOS,
  ASSINATURAS,
  AUTORIDADES,
  GRUPOS_DE_DESTINO,
  PERFIS,
  QUARTOS_DE_CRUZ,
  TEMAS_DO_NAO_SER,
  TIPOS_AURICOS,
} from '../human-design.constants';
import {
  emLista,
  inteiroEntre,
  noFormato,
} from '../../common/validation-messages';
import { IsCentrosCompletos } from '../validators/is-centros-completos.validator';

export class CentrosEnergeticosDto {
  @IsString()
  definidos!: string;
  @IsString()
  indefinidos!: string;
  @IsString()
  abertos!: string;
}

/** Os dois portões do canal, ex.: `10-20`. */
const CANAL = /^\d{1,2}-\d{1,2}$/;
/** Os quatro portões da cruz, ex.: `4/49 - 23/43`. */
const PORTOES = /^\d{1,2}\/\d{1,2} - \d{1,2}\/\d{1,2}$/;

export class CanalDto {
  @IsString()
  @Matches(CANAL, { message: noFormato('10-20') })
  id!: string;
  @IsString()
  nome!: string;
}

/** Cada ativação é o portão do planeta, de 1 a 64 (decisão 9). */
const PORTAO = inteiroEntre(1, 64);

export class PontosAtivacaoDto {
  @IsInt({ message: PORTAO })
  @Min(1, { message: PORTAO })
  @Max(64, { message: PORTAO })
  sol!: number;
  @IsInt({ message: PORTAO })
  @Min(1, { message: PORTAO })
  @Max(64, { message: PORTAO })
  terra!: number;
  @IsInt({ message: PORTAO })
  @Min(1, { message: PORTAO })
  @Max(64, { message: PORTAO })
  lua!: number;
}

export class AtivacoesDto {
  @ValidateNested()
  @Type(() => PontosAtivacaoDto)
  personalidade!: PontosAtivacaoDto;
  @ValidateNested()
  @Type(() => PontosAtivacaoDto)
  desenho!: PontosAtivacaoDto;
}

export class CruzEncarnacaoDto {
  @IsString()
  @IsIn(ANGULOS, { message: emLista(ANGULOS) })
  angulo!: string;
  @IsString()
  @IsIn(GRUPOS_DE_DESTINO, { message: emLista(GRUPOS_DE_DESTINO) })
  grupo_de_destino!: string;
  @IsString()
  cruz!: string;
  @IsString()
  @Matches(PORTOES, { message: noFormato('4/49 - 23/43') })
  portoes!: string;
  @IsString()
  @IsIn(QUARTOS_DE_CRUZ, { message: emLista(QUARTOS_DE_CRUZ) })
  quarto_de_cruz!: string;
}

export class CreateHumanDesignDto {
  @IsString()
  userId!: string;
  @IsString()
  @IsIn(TIPOS_AURICOS, { message: emLista(TIPOS_AURICOS) })
  tipo_aurico!: string;
  @IsString()
  aura!: string;
  @IsString()
  energia!: string;
  @IsString()
  palavra_chave!: string;
  @IsString()
  estrategia!: string;
  @IsString()
  @IsIn(ASSINATURAS, { message: emLista(ASSINATURAS) })
  assinatura!: string;
  @IsString()
  @IsIn(TEMAS_DO_NAO_SER, { message: emLista(TEMAS_DO_NAO_SER) })
  tema_do_nao_ser!: string;
  @IsString()
  @IsIn(AUTORIDADES, { message: emLista(AUTORIDADES) })
  autoridade!: string;
  @IsString()
  @IsIn(PERFIS, { message: emLista(PERFIS) })
  perfil!: string;

  @ValidateNested()
  @Type(() => CentrosEnergeticosDto)
  @IsCentrosCompletos()
  centros_energeticos!: CentrosEnergeticosDto;

  @ValidateNested({ each: true })
  @Type(() => CanalDto)
  @IsArray()
  canais!: CanalDto[];

  @ValidateNested()
  @Type(() => AtivacoesDto)
  ativacoes!: AtivacoesDto;

  @ValidateNested()
  @Type(() => CruzEncarnacaoDto)
  encarnacao!: CruzEncarnacaoDto;
}
