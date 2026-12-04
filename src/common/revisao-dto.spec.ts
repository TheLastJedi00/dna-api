import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateAstrologyDto } from '../astrology/dto/update-astrology.dto';
import { UpdateHumanDesignDto } from '../human-design/dto/update-human-design.dto';
import { UpdateNumerologyDto } from '../numerology/dto/update-numerology.dto';

/**
 * Spec 012, Estratégia 8: origem e revisão só a API grava (ao preencher,
 * salvar ou confirmar). Com o `forbidNonWhitelisted` do `ValidationPipe`, o
 * corpo do PATCH que tentar mandá-los é recusado.
 */
describe.each<[string, new () => object]>([
  ['human-design', UpdateHumanDesignDto],
  ['numerology', UpdateNumerologyDto],
  ['astrology', UpdateAstrologyDto],
])('%s: PATCH não aceita os campos de revisão', (_, Dto) => {
  it.each([
    'origem',
    'revisao',
    'revisadoPor',
    'revisadoEm',
    'calculadoCom',
    'nascimentoAlterado',
  ])('%s', async (campo) => {
    const erros = await validate(plainToInstance(Dto, { [campo]: 'x' }), {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
    expect(erros.map((e) => e.property)).toContain(campo);
  });
});
