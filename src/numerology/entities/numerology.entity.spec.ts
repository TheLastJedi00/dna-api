import { Numerology } from './numerology.entity';

/**
 * Spec 011: períodos em anos e validade do ano pessoal como período chegam ao
 * prompt sem mudar o texto montado.
 */
describe('Numerology.toPrompt', () => {
  const numerology = new Numerology({
    userId: 'u1',
    ciclos_de_vida: [
      { inicio: 2000, fim: 2033, numero: 2 },
      { inicio: 2060, fim: 'em diante', numero: 8 },
    ],
    ano_pessoal: {
      atual: { numero: 2, validade: 'de 12/08/2025 até 11/08/2026' },
      proximo: { numero: 3, validade: 'de 12/08/2026 até 11/08/2027' },
    },
  });

  it('mostra os períodos em anos e o último em aberto', () => {
    expect(numerology.toPrompt()).toContain(
      'Ciclos de Vida: 2000-2033(2), 2060-em diante(8)',
    );
  });

  it('mostra o período do ano pessoal', () => {
    expect(numerology.toPrompt()).toContain(
      'Ano Pessoal Atual: 2 (de 12/08/2025 até 11/08/2026)',
    );
  });
});
