import { Supply } from './supply.entity';

/** Spec 013: marca de edição manual preservada na leitura do Firestore. */
describe('Supply.fromDoc', () => {
  const base = {
    id: 'u1-astrology-sol',
    pillar: 'astrology',
    module: 'sol',
    userId: 'u1',
    topics: [{ title: 'T', items: ['a'] }],
  };

  it('documento antigo (sem edição) continua válido', () => {
    const s = Supply.fromDoc(base);
    expect(s).toBeInstanceOf(Supply);
    expect(s.id).toBe('u1-astrology-sol');
    expect(s.topics).toEqual([{ title: 'T', items: ['a'] }]);
    expect(s.editadoEm).toBeUndefined();
    expect(s.editadoPor).toBeUndefined();
  });

  it('preserva editadoEm e editadoPor', () => {
    const s = Supply.fromDoc({
      ...base,
      editadoEm: '2026-12-08T12:00:00.000Z',
      editadoPor: 'analista-1',
    });
    expect(s.editadoEm).toBe('2026-12-08T12:00:00.000Z');
    expect(s.editadoPor).toBe('analista-1');
  });
});

describe('Supply.editarTopico', () => {
  const novo = () =>
    new Supply('astrology', 'sol', 'u1', [
      { title: 'A', items: ['a1'] },
      { title: 'B', items: ['b1', 'b2'] },
    ]);

  it('troca só o tópico do índice e grava a marca de edição', () => {
    const s = novo();
    s.editarTopico(
      1,
      { title: 'B2', items: ['x'] },
      'analista-1',
      '2026-12-08T12:00:00.000Z',
    );
    expect(s.topics).toEqual([
      { title: 'A', items: ['a1'] },
      { title: 'B2', items: ['x'] },
    ]);
    expect(s.editadoPor).toBe('analista-1');
    expect(s.editadoEm).toBe('2026-12-08T12:00:00.000Z');
  });

  it.each([-1, 2, 1.5, NaN])('índice %p fora da lista → 404', (i) => {
    const s = novo();
    expect(() =>
      s.editarTopico(i, { title: 'X', items: ['x'] }, 'a', 'agora'),
    ).toThrow('Tópico não encontrado.');
    expect(s.editadoPor).toBeUndefined();
  });
});
