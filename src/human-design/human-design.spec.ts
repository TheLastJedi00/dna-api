import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateHumanDesignDto } from './dto/create-human-design.dto';
import { HumanDesign } from './entities/human-design.model';

/**
 * Cobre o que a spec 006 acrescentou ao Desenho Humano: os quatro campos que
 * viraram enumerados no formulário só aceitam os valores da lista, e o grupo
 * de destino chega ao prompt sem quebrar documentos gravados antes dele.
 */
function makePayload(overrides: Record<string, unknown> = {}) {
  return {
    userId: 'user-1',
    tipo_aurico: 'Geradora',
    aura: 'Aberta e Envolvente',
    energia: 'Gera Energia',
    palavra_chave: 'Construtora',
    estrategia: 'Responder à Vida',
    assinatura: 'Satisfação',
    tema_do_nao_ser: 'Frustração',
    autoridade: 'Sacral',
    perfil: '1/3',
    centros_energeticos: {
      definidos: 'Garganta, G, Sacral',
      indefinidos: 'Cabeça, Ajna, Coração, Plexo Solar, Raiz',
      abertos: 'Baço',
    },
    canais: [{ id: '34-20', nome: 'Do Carisma' }],
    ativacoes: {
      personalidade: { sol: 1, terra: 2, lua: 3 },
      desenho: { sol: 4, terra: 5, lua: 6 },
    },
    encarnacao: {
      angulo: 'Ângulo Direito',
      grupo_de_destino: 'Pessoal',
      cruz: 'Cruz da Explicação',
      portoes: '4/49 - 23/43',
      quarto_de_cruz: 'Quarto 1 - Iniciação',
    },
    ...overrides,
  };
}

async function validatePayload(payload: Record<string, unknown>) {
  return validate(plainToInstance(CreateHumanDesignDto, payload));
}

/** Nomes dos campos inválidos, incluindo os aninhados em `encarnacao`. */
function invalidFields(errors: Awaited<ReturnType<typeof validate>>) {
  return errors.flatMap((error) =>
    error.children?.length
      ? error.children.map((child) => child.property)
      : [error.property],
  );
}

describe('CreateHumanDesignDto', () => {
  it('aceita o payload que o formulário envia', async () => {
    expect(await validatePayload(makePayload())).toHaveLength(0);
  });

  it('recusa tipo áurico fora da lista', async () => {
    const errors = await validatePayload(
      makePayload({ tipo_aurico: 'Geradora Reflexiva' }),
    );
    expect(invalidFields(errors)).toContain('tipo_aurico');
  });

  it.each([
    ['angulo', 'Ângulo Torto'],
    ['grupo_de_destino', 'Impessoal'],
    ['quarto_de_cruz', 'Quarto 5 - Iniciação'],
  ])('recusa %s fora da lista', async (campo, valor) => {
    const errors = await validatePayload(
      makePayload({
        encarnacao: { ...makePayload().encarnacao, [campo]: valor },
      }),
    );
    expect(invalidFields(errors)).toContain(campo);
  });

  it('recusa encarnação sem grupo de destino', async () => {
    const { grupo_de_destino, ...encarnacao } = makePayload().encarnacao;
    void grupo_de_destino;
    const errors = await validatePayload(makePayload({ encarnacao }));
    expect(invalidFields(errors)).toContain('grupo_de_destino');
  });
});

/** Caminho completo de cada campo inválido, ex.: `ativacoes.desenho.lua`. */
function invalidPaths(
  errors: Awaited<ReturnType<typeof validate>>,
  prefix = '',
): string[] {
  return errors.flatMap((error) => {
    const path = prefix ? `${prefix}.${error.property}` : error.property;
    return error.children?.length ? invalidPaths(error.children, path) : [path];
  });
}

/**
 * Spec 011: listas fechadas e formatos do formulário também valem na API,
 * para que nenhum cliente grave um valor que o formulário não oferece.
 */
describe('CreateHumanDesignDto (spec 011)', () => {
  it.each([
    ['assinatura', 'Alegria'],
    ['tema_do_nao_ser', 'Tristeza'],
    ['autoridade', 'Plexo Solar'],
    ['perfil', '7/3'],
    ['perfil', '2 / 4'],
  ])('recusa %s = %j', async (campo, valor) => {
    const errors = await validatePayload(makePayload({ [campo]: valor }));
    expect(invalidPaths(errors)).toContain(campo);
  });

  it.each([
    ['assinatura', 'Surpresa'],
    ['tema_do_nao_ser', 'Decepção'],
    ['autoridade', 'Lunar'],
    ['perfil', '6/2'],
  ])('aceita %s = %j', async (campo, valor) => {
    const errors = await validatePayload(makePayload({ [campo]: valor }));
    expect(invalidPaths(errors)).not.toContain(campo);
  });
});

describe('CreateHumanDesignDto (spec 011): formatos', () => {
  it.each(['10-20', '1-8', '64-47'])('aceita canal %j', async (id) => {
    const errors = await validatePayload(
      makePayload({ canais: [{ id, nome: 'Canal' }] }),
    );
    expect(invalidPaths(errors)).toHaveLength(0);
  });

  it.each(['10 - 20', '10/20', '1020', '100-2', ''])(
    'recusa canal %j',
    async (id) => {
      const errors = await validatePayload(
        makePayload({ canais: [{ id, nome: 'Canal' }] }),
      );
      expect(invalidPaths(errors)).toContain('canais.0.id');
    },
  );

  it.each([0, 65, 2.5, -1])('recusa ativação %j', async (valor) => {
    const errors = await validatePayload(
      makePayload({
        ativacoes: {
          personalidade: { sol: 1, terra: 2, lua: 3 },
          desenho: { sol: 4, terra: 5, lua: valor },
        },
      }),
    );
    expect(invalidPaths(errors)).toContain('ativacoes.desenho.lua');
  });

  it.each([1, 64])('aceita ativação %j', async (valor) => {
    const errors = await validatePayload(
      makePayload({
        ativacoes: {
          personalidade: { sol: valor, terra: 2, lua: 3 },
          desenho: { sol: 4, terra: 5, lua: 6 },
        },
      }),
    );
    expect(invalidPaths(errors)).toHaveLength(0);
  });

  it.each(['10/15 - 25/30', '4/49 - 23/43'])(
    'aceita portões %j',
    async (portoes) => {
      const errors = await validatePayload(
        makePayload({ encarnacao: { ...makePayload().encarnacao, portoes } }),
      );
      expect(invalidPaths(errors)).toHaveLength(0);
    },
  );

  it.each(['1, 2, 3', '4/49-23/43', '4/49 - 23', ''])(
    'recusa portões %j',
    async (portoes) => {
      const errors = await validatePayload(
        makePayload({ encarnacao: { ...makePayload().encarnacao, portoes } }),
      );
      expect(invalidPaths(errors)).toContain('encarnacao.portoes');
    },
  );
});

describe('CreateHumanDesignDto (spec 011): centros', () => {
  const centros = (definidos: string, indefinidos: string, abertos: string) =>
    makePayload({ centros_energeticos: { definidos, indefinidos, abertos } });

  it('aceita os 9 centros distribuídos nos três grupos', async () => {
    const errors = await validatePayload(
      centros(
        'Cabeça, Ajna',
        'Garganta, G, Coração, Sacral',
        'Plexo Solar, Baço, Raiz',
      ),
    );
    expect(invalidPaths(errors)).toHaveLength(0);
  });

  it('aceita grupo vazio', async () => {
    const todos =
      'Cabeça, Ajna, Garganta, G, Coração, Sacral, Plexo Solar, Baço, Raiz';
    const errors = await validatePayload(centros('', todos, ''));
    expect(invalidPaths(errors)).toHaveLength(0);
  });

  it.each([
    [
      'faltando um centro',
      'Cabeça, Ajna',
      'Garganta, G, Coração, Sacral',
      'Plexo Solar, Baço',
    ],
    [
      'repetido em dois grupos',
      'Cabeça, Ajna, Raiz',
      'Garganta, G, Coração, Sacral',
      'Plexo Solar, Baço, Raiz',
    ],
    [
      'nome fora da lista',
      'Cabeça, Ajna',
      'Garganta, Centro G, Coração, Sacral',
      'Plexo Solar, Baço, Raiz',
    ],
    ['"Todos" em vez dos nomes', '', 'Todos', ''],
    [
      '"Nenhum" como valor',
      'Nenhum',
      'Cabeça, Ajna, Garganta, G, Coração, Sacral, Plexo Solar, Baço, Raiz',
      'Nenhum',
    ],
  ])(
    'recusa centros com %s',
    async (_caso, definidos, indefinidos, abertos) => {
      const errors = await validatePayload(
        centros(definidos, indefinidos, abertos),
      );
      expect(invalidPaths(errors)).toContain('centros_energeticos');
    },
  );
});

/** Mensagens de erro do campo, em todos os níveis. */
function messagesOf(errors: Awaited<ReturnType<typeof validate>>): string[] {
  return errors.flatMap((error) => [
    ...Object.values(error.constraints ?? {}),
    ...messagesOf(error.children ?? []),
  ]);
}

describe('CreateHumanDesignDto (spec 011): mensagens', () => {
  it.each([
    [{ perfil: '7/3' }, 'perfil: escolha um destes valores: 1/3,'],
    [{ autoridade: 'X' }, 'autoridade: escolha um destes valores: Emocional,'],
    [{ tipo_aurico: 'X' }, 'tipo_aurico: escolha um destes valores: Geradora,'],
    [
      { canais: [{ id: '10/20', nome: 'C' }] },
      'id: use o formato do exemplo: 10-20.',
    ],
    [
      {
        ativacoes: {
          personalidade: { sol: 65, terra: 2, lua: 3 },
          desenho: { sol: 4, terra: 5, lua: 6 },
        },
      },
      'sol: use um número inteiro de 1 a 64.',
    ],
  ])('responde em português para %j', async (override, esperado) => {
    const errors = await validatePayload(makePayload(override));
    expect(messagesOf(errors).join(' | ')).toContain(esperado);
  });
});

describe('HumanDesign.toPrompt', () => {
  it('inclui o grupo de destino', () => {
    const prompt = new HumanDesign(makePayload()).toPrompt();
    expect(prompt).toContain('Encarnação (Grupo de Destino): Pessoal');
  });

  it('não quebra em documento gravado antes do grupo de destino', () => {
    const { grupo_de_destino, ...encarnacao } = makePayload().encarnacao;
    void grupo_de_destino;
    const antigo = new HumanDesign(makePayload({ encarnacao }));
    expect(antigo.toPrompt()).toContain('Encarnação (Grupo de Destino): ');
  });
});
