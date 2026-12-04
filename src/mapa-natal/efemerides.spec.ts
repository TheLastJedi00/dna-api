import { normalizar } from './efemerides';

describe('normalizar', () => {
  it.each([
    [0, 0],
    [360, 0],
    [-10, 350],
    [725, 5],
  ])('%p → %p', (graus, esperado) => {
    expect(normalizar(graus)).toBe(esperado);
  });
});
