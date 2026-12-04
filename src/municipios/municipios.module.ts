import { Module } from '@nestjs/common';
import { MunicipiosController } from './municipios.controller';

@Module({ controllers: [MunicipiosController] })
export class MunicipiosModule {}
