import { encarnacaoDe } from './encarnacao';

describe('cruz de encarnação (Estratégia 9)', () => {
  it('ângulo direito: + número do quarto (Sol no 26, 2/5 → Governo 4)', () => {
    expect(
      encarnacaoDe({ sol: 26, terra: 45 }, { sol: 6, terra: 36 }, '2/5'),
    ).toEqual({
      portoes: '26/45 - 6/36',
      angulo: 'Ângulo Direito',
      grupo_de_destino: 'Pessoal',
      quarto_de_cruz: 'Quarto 4 - Mutação',
      cruz: 'Cruz do Governo 4',
    });
  });

  it('mapa real de 12/08/2000: Sol no 4, 2/4 → Explicação 3', () => {
    expect(
      encarnacaoDe({ sol: 4, terra: 49 }, { sol: 23, terra: 43 }, '2/4'),
    ).toMatchObject({
      portoes: '4/49 - 23/43',
      quarto_de_cruz: 'Quarto 3 - Dualidade',
      cruz: 'Cruz da Explicação 3',
    });
  });

  it('ângulo esquerdo, conferido no Maia Mechanics: Sol no 2, 5/1 → Desafio 1', () => {
    expect(
      encarnacaoDe({ sol: 2, terra: 1 }, { sol: 49, terra: 4 }, '5/1'),
    ).toEqual({
      portoes: '2/1 - 49/4',
      angulo: 'Ângulo Esquerdo',
      grupo_de_destino: 'Transpessoal',
      quarto_de_cruz: 'Quarto 2 - Civilização',
      cruz: 'Cruz do Desafio 1',
    });
  });

  it.each([
    [1, 'Cruz do Desafio 2'], // quarto 4: o oposto do 2
    [13, 'Cruz das Máscaras 1'], // quarto 1
    [7, 'Cruz das Máscaras 2'], // quarto 3
  ])('ângulo esquerdo: Sol no %i → %s', (sol, cruz) => {
    expect(
      encarnacaoDe({ sol, terra: 0 }, { sol: 0, terra: 0 }, '6/2').cruz,
    ).toBe(cruz);
  });

  it('justa posição (4/1): sem número', () => {
    expect(
      encarnacaoDe({ sol: 1, terra: 2 }, { sol: 4, terra: 49 }, '4/1'),
    ).toMatchObject({
      angulo: 'Justa Posição',
      grupo_de_destino: 'Justa Posição',
      cruz: 'Cruz da Autoexpressão',
    });
  });

  it.each(['1/3', '1/4', '2/4', '2/5', '3/5', '3/6', '4/6'])(
    '%s é ângulo direito',
    (perfil) => {
      expect(
        encarnacaoDe({ sol: 1, terra: 2 }, { sol: 4, terra: 49 }, perfil)
          .angulo,
      ).toBe('Ângulo Direito');
    },
  );

  it.each(['5/1', '5/2', '6/2', '6/3'])('%s é ângulo esquerdo', (perfil) => {
    expect(
      encarnacaoDe({ sol: 1, terra: 2 }, { sol: 4, terra: 49 }, perfil).angulo,
    ).toBe('Ângulo Esquerdo');
  });
});
