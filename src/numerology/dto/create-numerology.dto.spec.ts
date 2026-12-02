import { ValidationPipe } from '@nestjs/common';
import { CreateNumerologyDto } from './create-numerology.dto';
import { UpdateNumerologyDto } from './update-numerology.dto';

// Mesma configuração do main.ts: campo sem decorator é recusado.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
});

// Spec 011 (decisão 11): os períodos são anos, como os dados gravados.
const periodo = (inicio: number, fim: unknown, numero = 1) => ({
  inicio,
  fim,
  numero,
});

function payload(fim: unknown = 'em diante') {
  return {
    userId: 'u1',
    perfil: {
      motivacao: 1,
      impressao: 2,
      expressao: 3,
      destino: 4,
      missao: 11,
      data_natalicia: 12,
      numero_psiquico: 7,
      talento_oculto: 33,
    },
    ciclos_de_vida: [
      periodo(2000, 2033, 2),
      periodo(2033, 2060, 3),
      periodo(2060, fim, 8),
    ],
    desafios: [
      periodo(2000, 2033, 1),
      periodo(2033, 2060, 0),
      periodo(2060, fim, 5),
    ],
    momentos_decisivos: [
      periodo(2000, 2033, 1),
      periodo(2033, 2042, 5),
      periodo(2042, 2051, 7),
      periodo(2051, fim, 11),
    ],
    ano_pessoal: {
      atual: { numero: 2, validade: 'de 12/08/2025 até 11/08/2026' },
      proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
    },
    extras: {
      tendencias_ocultas: [1, 2],
      respostas_subconscientes: 7,
      numeros_favoraveis: [1, 6, 12, 27],
    },
  };
}

type Payload = ReturnType<typeof payload>;

async function errorsOf(metatype: unknown, body: unknown): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: metatype as never });
    return [];
  } catch (e) {
    return (e as { getResponse(): { message: string[] } }).getResponse()
      .message;
  }
}

/** A resposta tem erro no campo `path` (ex.: `desafios.1.numero`)? */
const hasError = (errors: string[], path: string) =>
  errors.some((m) => m.startsWith(`${path}:`) || m.startsWith(`${path} `));

function edit(change: (body: Payload) => void): Payload {
  const body = payload();
  change(body);
  return body;
}

describe('Numerologia — payload do formulário', () => {
  it('aceita o payload completo no cadastro e na edição', async () => {
    expect(await errorsOf(CreateNumerologyDto, payload())).toEqual([]);
    expect(await errorsOf(UpdateNumerologyDto, payload())).toEqual([]);
  });
});

describe('Numerologia — campo fim dos períodos', () => {
  it.each([
    ['ano', 2090],
    ['texto (último ciclo em aberto)', 'em diante'],
  ])('aceita fim como %s no cadastro e na edição', async (_label, fim) => {
    expect(await errorsOf(CreateNumerologyDto, payload(fim))).toEqual([]);
    expect(await errorsOf(UpdateNumerologyDto, payload(fim))).toEqual([]);
  });

  it('recusa fim ausente', async () => {
    const body = payload();
    delete (body.ciclos_de_vida[2] as { fim?: unknown }).fim;
    const errors = await errorsOf(CreateNumerologyDto, body);
    expect(errors.some((m) => m.includes('ciclos_de_vida.2.fim'))).toBe(true);
  });

  it.each([
    ['vazio', ''],
    ['booleano', true],
    ['objeto', { a: 1 }],
  ])('recusa fim %s', async (_label, fim) => {
    const errors = await errorsOf(CreateNumerologyDto, payload(fim));
    expect(errors.some((m) => m.includes('fim'))).toBe(true);
  });
});

describe('Numerologia — faixas (spec 011)', () => {
  it.each([0, 34, 2.5])('recusa número do perfil %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.perfil.motivacao = valor)),
    );
    expect(hasError(errors, 'perfil.motivacao')).toBe(true);
  });

  it.each([1, 12, 33])('aceita número do perfil %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.perfil.motivacao = valor)),
    );
    expect(errors).toEqual([]);
  });

  it.each([
    ['ciclos_de_vida', 0],
    ['ciclos_de_vida', 34],
    ['momentos_decisivos', 34],
  ] as const)('recusa número de %s = %j', async (grupo, valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b[grupo][0].numero = valor)),
    );
    expect(hasError(errors, `${grupo}.0.numero`)).toBe(true);
  });

  it.each([9, -1])('recusa número de desafio %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.desafios[0].numero = valor)),
    );
    expect(hasError(errors, 'desafios.0.numero')).toBe(true);
  });

  it.each([1899, 2201, 28])('recusa início %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.ciclos_de_vida[0].inicio = valor)),
    );
    expect(hasError(errors, 'ciclos_de_vida.0.inicio')).toBe(true);
  });
});

describe('Numerologia — fim do período (spec 011)', () => {
  it.each([
    ['antes do início', 1999],
    ['igual ao início', 2000],
    ['fora da faixa', 2300],
    ['texto que não é "em diante"', 'diante'],
    ['"?"', '?'],
  ])('recusa fim %s', async (_caso, fim) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => ((b.ciclos_de_vida[0] as { fim: unknown }).fim = fim)),
    );
    expect(hasError(errors, 'ciclos_de_vida.0.fim')).toBe(true);
  });

  it.each(['ciclos_de_vida', 'desafios', 'momentos_decisivos'] as const)(
    'recusa "em diante" antes do último período de %s',
    async (grupo) => {
      const errors = await errorsOf(
        CreateNumerologyDto,
        edit((b) => ((b[grupo][0] as { fim: unknown }).fim = 'em diante')),
      );
      expect(hasError(errors, grupo)).toBe(true);
    },
  );
});

describe('Numerologia — ano pessoal e extras (spec 011)', () => {
  it.each([0, 10])('recusa número do ano pessoal %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.ano_pessoal.atual.numero = valor)),
    );
    expect(hasError(errors, 'ano_pessoal.atual.numero')).toBe(true);
  });

  it.each([
    ['tendencias_ocultas', 0],
    ['tendencias_ocultas', 100],
    ['numeros_favoraveis', 1.5],
  ] as const)('recusa %s com %j', async (lista, valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.extras[lista] = [valor])),
    );
    expect(hasError(errors, `extras.${lista}`)).toBe(true);
  });

  it('aceita números favoráveis até 99', async () => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.extras.numeros_favoraveis = [1, 27, 99])),
    );
    expect(errors).toEqual([]);
  });

  it.each([1, 10])('recusa respostas subconscientes %j', async (valor) => {
    const errors = await errorsOf(
      CreateNumerologyDto,
      edit((b) => (b.extras.respostas_subconscientes = valor)),
    );
    expect(hasError(errors, 'extras.respostas_subconscientes')).toBe(true);
  });
});

describe('Numerologia — validade do ano pessoal (spec 011)', () => {
  it.each(['2026', 'até 12/08/26', 'de 12/08/2026 até 11/08/2025'])(
    'recusa validade %j',
    async (validade) => {
      const errors = await errorsOf(
        CreateNumerologyDto,
        edit((b) => (b.ano_pessoal.proximo.validade = validade)),
      );
      expect(hasError(errors, 'ano_pessoal.proximo.validade')).toBe(true);
    },
  );
});
