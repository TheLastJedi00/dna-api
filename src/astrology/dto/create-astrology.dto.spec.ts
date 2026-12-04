import { ValidationPipe } from '@nestjs/common';
import { CreateAstrologyDto } from './create-astrology.dto';
import { UpdateAstrologyDto } from './update-astrology.dto';

// Mesma configuração do main.ts.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

const ponto = (
  signo: string,
  casaAstrologica: number,
  planetas: string | null = null,
) => ({
  signo,
  casaAstrologica,
  planetas,
});

function payload() {
  return {
    userId: 'u1',
    triadeAstrologica: {
      sol: ponto('Leão', 10, 'Vênus'),
      ascendente: ponto('Escorpião', 1),
      lua: ponto('Peixes', 3),
    },
    meioDoCeu: ponto('Leão', 10),
    dinheiro: ponto('Capricórnio', 2),
    comunicacao: ponto('Áries', 6),
    elementos: { fogo: 2, terra: 5, ar: 2, agua: 5 },
  };
}

async function errorsOf(metatype: unknown, body: unknown): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: metatype as never });
    return [];
  } catch (e) {
    return (e as { getResponse(): { message: string[] } }).getResponse()
      .message;
  }
}

const hasError = (errors: string[], path: string) =>
  errors.some((m) => m.startsWith(`${path}:`) || m.startsWith(`${path} `));

describe('Astrologia — validação (spec 011)', () => {
  it('aceita o payload do formulário no cadastro e na edição', async () => {
    expect(await errorsOf(CreateAstrologyDto, payload())).toEqual([]);
    expect(await errorsOf(UpdateAstrologyDto, payload())).toEqual([]);
  });

  it.each(['Aries', 'leão', 'Serpentário', ''])(
    'recusa signo %j',
    async (signo) => {
      const body = payload();
      body.dinheiro.signo = signo;
      expect(
        hasError(await errorsOf(CreateAstrologyDto, body), 'dinheiro.signo'),
      ).toBe(true);
    },
  );

  it.each([0, 13, 2.5])('recusa casa %j', async (casa) => {
    const body = payload();
    body.triadeAstrologica.lua.casaAstrologica = casa;
    expect(
      hasError(
        await errorsOf(CreateAstrologyDto, body),
        'triadeAstrologica.lua.casaAstrologica',
      ),
    ).toBe(true);
  });

  it.each([-1, 15, 1.5])('recusa elemento %j', async (valor) => {
    const body = payload();
    body.elementos.agua = valor;
    expect(
      hasError(await errorsOf(CreateAstrologyDto, body), 'elementos.agua'),
    ).toBe(true);
  });

  it('aceita até 14 num elemento (os 14 pontos do astro.com)', async () => {
    const body = payload();
    body.elementos = { fogo: 0, terra: 14, ar: 0, agua: 0 };
    expect(await errorsOf(CreateAstrologyDto, body)).toEqual([]);
  });

  it('aceita planetas ausentes (opcional)', async () => {
    const body = payload();
    body.comunicacao.planetas = null;
    expect(await errorsOf(CreateAstrologyDto, body)).toEqual([]);
  });
});
