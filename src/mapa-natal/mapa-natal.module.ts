import { Module } from '@nestjs/common';
import { AstrologyModule } from '../astrology/astrology.module';
import { HumanDesignModule } from '../human-design/human-design.module';
import { NumerologyModule } from '../numerology/numerology.module';
import { EfemeridesFreeHumanDesign } from './efemerides-free-human-design';
import { EFEMERIDES, PreenchimentoService } from './preenchimento.service';

/** Cálculo e preenchimento automático dos pilares (spec 012). */
@Module({
  imports: [HumanDesignModule, NumerologyModule, AstrologyModule],
  providers: [
    PreenchimentoService,
    { provide: EFEMERIDES, useClass: EfemeridesFreeHumanDesign },
  ],
  exports: [PreenchimentoService],
})
export class MapaNatalModule {}
