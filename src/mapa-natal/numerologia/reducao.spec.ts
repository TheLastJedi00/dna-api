import { reduzir, somaDosAlgarismos } from './reducao';

describe('reduzir', () => {
  it('soma os algarismos até um algarismo', () => {
    expect(reduzir(75)).toBe(3);
    expect(reduzir(29)).toBe(2);
    expect(reduzir(7)).toBe(7);
  });

  it('para no número mestre pedido', () => {
    expect(reduzir(29, [11, 22])).toBe(11);
    expect(reduzir(22, [11, 22])).toBe(22);
    expect(reduzir(33, [11, 22])).toBe(6);
  });

  it('somaDosAlgarismos junta vários números', () => {
    expect(somaDosAlgarismos(25, 11, 1982)).toBe(29);
  });
});
