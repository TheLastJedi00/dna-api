import {
  formatarPeriodo,
  lerPeriodo,
  periodoValido,
} from './periodo-ano-pessoal';

describe('periodo-ano-pessoal', () => {
  it('lê o texto gravado', () => {
    expect(lerPeriodo('de 12/08/2025 até 11/08/2026')).toEqual({
      inicio: new Date(2025, 7, 12),
      fim: new Date(2026, 7, 11),
    });
  });

  it('formata de volta no mesmo texto', () => {
    expect(
      formatarPeriodo({
        inicio: new Date(2025, 7, 12),
        fim: new Date(2026, 7, 11),
      }),
    ).toBe('de 12/08/2025 até 11/08/2026');
  });

  it.each([
    'de 12/08/2025 até 11/08/2026',
    'de 01/01/2026 até 31/12/2026',
    'de 29/02/2024 até 28/02/2025',
  ])('aceita %j', (texto) => expect(periodoValido(texto)).toBe(true));

  it.each([
    ['ano só', '2026'],
    ['ano com 2 dígitos', 'de 12/08/25 até 11/08/26'],
    ['outro separador', '12/08/2025 a 11/08/2026'],
    ['data que não existe', 'de 31/02/2026 até 01/03/2026'],
    ['fim antes do início', 'de 12/08/2026 até 11/08/2025'],
    ['fim igual ao início', 'de 12/08/2026 até 12/08/2026'],
    ['um ano inteiro ou mais', 'de 12/08/2025 até 12/08/2026'],
    ['texto vazio', ''],
  ])('recusa %s', (_caso, texto) => expect(periodoValido(texto)).toBe(false));
});
