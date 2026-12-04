import { NUMEROS_FAVORAVEIS_BASE } from './favoraveis.constants';
import { listaFavoravel, numerosFavoraveis } from './favoraveis';

const NAO_MULTIPLOS_DE_3 = Array.from({ length: 31 }, (_, i) => i + 1).filter(
  (d) => d % 3 !== 0,
);

describe('progressão dos números favoráveis (decisão 8)', () => {
  it.each([
    [1, 5, [1, 5, 10, 11, 16, 17, 22, 23, 28, 29]],
    [1, 7, [1, 7, 14, 15, 22, 23, 30, 31]],
    [1, 2, NAO_MULTIPLOS_DE_3],
    [2, 7, [2, 7, 14, 16, 23, 25]], // o próximo seria 32
    [5, 7, [5, 7, 14, 19, 26, 31]],
    [3, 9, [3, 9, 18, 21, 30]],
  ])('%i e %i', (primeiro, segundo, lista) => {
    expect(listaFavoravel(primeiro, segundo)).toEqual(lista);
  });
});

/** Datas conferidas no NumWeb (spec 012, Estratégia 4). */
describe('números favoráveis pela data de nascimento', () => {
  const L15 = [1, 5, 10, 11, 16, 17, 22, 23, 28, 29];
  const L17 = [1, 7, 14, 15, 22, 23, 30, 31];
  const L27 = [2, 7, 14, 16, 23, 25];
  it.each([
    ['1990-01-10', L15],
    ['1990-05-10', L15],
    ['1990-06-10', L15],
    ['1990-10-10', L15],
    ['1990-03-10', L17],
    ['1990-04-10', L17],
    ['1990-07-29', L17],
    ['1982-11-25', L17],
    ['1991-12-11', L17],
    ['1990-08-10', NAO_MULTIPLOS_DE_3],
    ['1990-09-10', NAO_MULTIPLOS_DE_3],
    ['1990-02-25', L27],
    ['1990-11-10', L27],
    ['1990-12-20', L27],
    ['2001-02-11', [5, 7, 14, 19, 26, 31]],
  ])('%s', (data, lista) => {
    expect(numerosFavoraveis(data)).toEqual(lista);
  });

  it('tabela completa: 366 datas (29/02 incluído), todas com lista válida', () => {
    let datas = 0;
    for (let mes = 1; mes <= 12; mes++) {
      const diasNoMes = new Date(2024, mes, 0).getDate(); // 2024 é bissexto
      expect(NUMEROS_FAVORAVEIS_BASE[mes - 1]).toHaveLength(diasNoMes);
      for (let dia = 1; dia <= diasNoMes; dia++) {
        const data = `2024-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
        const lista = numerosFavoraveis(data);
        expect(lista.length).toBeGreaterThan(1);
        expect(lista).toEqual([...new Set(lista)].sort((a, b) => a - b));
        expect(Math.max(...lista)).toBeLessThanOrEqual(31);
        datas++;
      }
    }
    expect(datas).toBe(366);
  });

  it.each(['1990-02-30', '1990-04-31', '1990-13-01'])(
    'data que não existe (%s) → lista vazia',
    (data) => {
      expect(numerosFavoraveis(data)).toEqual([]);
    },
  );
});
