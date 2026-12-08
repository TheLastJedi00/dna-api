import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { EditarTopicoDto } from './editar-topico.dto';

/** Spec 013, Estratégia 2: corpo do PATCH de um tópico da análise. */
async function erros(corpo: object) {
  const dto = plainToInstance(EditarTopicoDto, corpo);
  const lista = await validate(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  return { dto, lista };
}

describe('EditarTopicoDto', () => {
  it('aceita título e itens válidos, aparando espaços', async () => {
    const { dto, lista } = await erros({
      title: '  Missão  ',
      items: ['  Primeiro item ', 'Segundo'],
    });
    expect(lista).toEqual([]);
    expect(dto.title).toBe('Missão');
    expect(dto.items).toEqual(['Primeiro item', 'Segundo']);
  });

  it.each([
    ['título vazio', { title: '   ', items: ['a'] }, 'title'],
    ['título longo', { title: 'x'.repeat(201), items: ['a'] }, 'title'],
    ['sem título', { items: ['a'] }, 'title'],
    ['lista vazia', { title: 'T', items: [] }, 'items'],
    ['31 itens', { title: 'T', items: Array(31).fill('a') }, 'items'],
    ['item vazio', { title: 'T', items: ['a', '  '] }, 'items'],
    ['item longo', { title: 'T', items: ['x'.repeat(2001)] }, 'items'],
    ['item não texto', { title: 'T', items: [3] }, 'items'],
    ['items não lista', { title: 'T', items: 'a' }, 'items'],
    [
      'campo extra',
      { title: 'T', items: ['a'], editadoPor: 'x' },
      'editadoPor',
    ],
  ])('recusa %s', async (_, corpo, campo) => {
    const { lista } = await erros(corpo);
    expect(lista.map((e) => e.property)).toContain(campo);
  });

  it('mensagens em português, com o nome do campo', async () => {
    const { lista } = await erros({ title: '', items: [] });
    const textos = lista.flatMap((e) => Object.values(e.constraints ?? {}));
    expect(textos.length).toBeGreaterThan(0);
    for (const t of textos) {
      expect(t).toMatch(/^(title|items)/);
      expect(t).not.toMatch(/should|must/);
    }
  });
});
