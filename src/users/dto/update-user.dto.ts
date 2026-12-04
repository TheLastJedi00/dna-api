import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { IsMunicipioIbge } from '../../municipios/is-municipio-ibge.decorator';
import { PRONOUNS } from '../pronoun';
import type { Pronoun } from '../pronoun';

/**
 * Edição de usuário: apenas os campos de perfil. E-mail e `roles` não são
 * editáveis por aqui (fonte de verdade de autorização é o Firebase Auth).
 * `ValidationPipe` global com `whitelist` descarta qualquer campo fora destes.
 */
export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  fullName?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  birthDate?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  birthTime?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  birthPlace?: string;

  /** Código IBGE do município escolhido na lista (spec 012). Trocar `birthPlace` sem ele limpa o código antigo. */
  @IsOptional()
  @IsMunicipioIbge()
  birthPlaceIbge?: number;

  /** Texto livre; string vazia limpa o campo. */
  @IsOptional()
  @IsString()
  businessArea?: string;

  @IsOptional()
  @IsString()
  @IsIn(PRONOUNS)
  pronoun?: Pronoun;
}
