import { IsArray, IsString, ValidateBy, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { InteiroEntre } from '../../common/inteiro-entre.decorator';
import { FAIXAS } from '../numerology.constants';
import { periodoValido } from '../periodo-ano-pessoal';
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
  @InteiroEntre(...FAIXAS.anoPessoal)
  numero!: number;
  /** Período, ex.: `de 12/08/2025 até 11/08/2026` (decisão 10). */
  @IsString()
  @ValidateBy({
    name: 'isPeriodoAnoPessoal',
    validator: {
      validate: periodoValido,
      defaultMessage: () =>
        '$property: use o formato "de dd/mm/aaaa até dd/mm/aaaa", com o fim depois do início e antes de completar 1 ano.',
    },
  })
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
  @InteiroEntre(...FAIXAS.lista, { each: true })
  tendencias_ocultas!: number[];

  @InteiroEntre(...FAIXAS.respostasSubconscientes)
  respostas_subconscientes!: number;

  @IsArray()
  @InteiroEntre(...FAIXAS.lista, { each: true })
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
