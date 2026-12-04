import {
  BadRequestException,
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../auth/guards/auth.guard';
import { municipiosDaUf, UFS } from './municipios';

/** Lista de municípios para o campo cidade do cadastro (spec 012, Estratégia 3). */
@Controller('municipios')
@UseGuards(AuthGuard)
export class MunicipiosController {
  @Get()
  listar(@Query('uf') uf: string): { ibge: number; nome: string }[] {
    const sigla = (uf ?? '').toUpperCase();
    if (!(UFS as readonly string[]).includes(sigla)) {
      throw new BadRequestException('Informe uma UF válida, como PA ou SP.');
    }
    return municipiosDaUf(sigla).map(({ ibge, nome }) => ({ ibge, nome }));
  }
}
