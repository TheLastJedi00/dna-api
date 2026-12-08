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
