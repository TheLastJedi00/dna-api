import { emLista, inteiroEntre, noFormato } from './validation-messages';

describe('validation-messages', () => {
  it('lista os valores aceitos', () => {
    expect(emLista(['Sacral', 'Lunar'])).toBe(
      '$property: escolha um destes valores: Sacral, Lunar.',
    );
  });

  it('diz a faixa de inteiros', () => {
    expect(inteiroEntre(1, 64)).toBe(
      '$property: use um número inteiro de 1 a 64.',
    );
  });

  it('mostra o formato pelo exemplo', () => {
    expect(noFormato('10-20')).toBe(
      '$property: use o formato do exemplo: 10-20.',
    );
  });
});
