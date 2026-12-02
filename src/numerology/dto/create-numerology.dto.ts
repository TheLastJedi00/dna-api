import { IsArray, IsNumber, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { InteiroEntre } from '../../common/inteiro-entre.decorator';
import { FAIXAS } from '../numerology.constants';
import {
  EmDianteSoNoUltimo,
  IsFimDoPeriodo,
} from '../validators/periodo.validators';

const [NUM_MIN, NUM_MAX] = FAIXAS.numero;
const [ANO_MIN, ANO_MAX] = FAIXAS.ano;

export class PerfilNumerologicoDto {
  @InteiroEntre(NUM_MIN, NUM_MAX)
  motivacao!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  impressao!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  expressao!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  destino!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  missao!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  data_natalicia!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  numero_psiquico!: number;
  @InteiroEntre(NUM_MIN, NUM_MAX)
  talento_oculto!: number;
}

/** Início e fim de um período, em anos (decisão 11). */
abstract class PeriodoDto {
  @InteiroEntre(ANO_MIN, ANO_MAX)
  inicio!: number;
  /** Ano em que o período termina, ou texto no último (ex.: "em diante"). */
  @IsFimDoPeriodo()
  fim!: number | string;
}

/** Ciclo de vida ou momento decisivo. */
export class PeriodoNumerologicoDto extends PeriodoDto {
  @InteiroEntre(NUM_MIN, NUM_MAX)
  numero!: number;
}

export class DesafioDto extends PeriodoDto {
  @InteiroEntre(...FAIXAS.desafio)
  numero!: number;
}

export class AnoPessoalDto {
  @IsNumber()
  numero!: number;
  @IsString()
  validade!: string;
}

export class AnoPessoalDataDto {
  @ValidateNested()
  @Type(() => AnoPessoalDto)
  atual!: AnoPessoalDto;

  @ValidateNested()
  @Type(() => AnoPessoalDto)
  proximo!: AnoPessoalDto;
}

export class ExtrasNumerologicosDto {
  @IsArray()
  @IsNumber({}, { each: true })
  tendencias_ocultas!: number[];

  @IsNumber()
  respostas_subconscientes!: number;

  @IsArray()
  @IsNumber({}, { each: true })
  numeros_favoraveis!: number[];
}

export class CreateNumerologyDto {
  @IsString()
  userId!: string;

  @ValidateNested()
  @Type(() => PerfilNumerologicoDto)
  perfil!: PerfilNumerologicoDto;

  @ValidateNested({ each: true })
  @Type(() => PeriodoNumerologicoDto)
  @IsArray()
  @EmDianteSoNoUltimo()
  ciclos_de_vida!: PeriodoNumerologicoDto[];

  @ValidateNested({ each: true })
  @Type(() => DesafioDto)
  @IsArray()
  @EmDianteSoNoUltimo()
  desafios!: DesafioDto[];

  @ValidateNested({ each: true })
  @Type(() => PeriodoNumerologicoDto)
  @IsArray()
  @EmDianteSoNoUltimo()
  momentos_decisivos!: PeriodoNumerologicoDto[];

  @ValidateNested()
  @Type(() => AnoPessoalDataDto)
  ano_pessoal!: AnoPessoalDataDto;

  @ValidateNested()
  @Type(() => ExtrasNumerologicosDto)
  extras!: ExtrasNumerologicosDto;
}
