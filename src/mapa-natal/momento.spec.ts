import { instanteUtc, localDoNascimento } from './momento';

const utc = (data: string, hora: string, fuso: string) =>
  instanteUtc(data, hora, fuso).toISOString();

describe('instanteUtc (hora local → UTC pelo fuso histórico)', () => {
  it('Sudeste em horário de verão (jan/1991, UTC−2)', () => {
    expect(utc('1991-01-15', '12:00', 'America/Sao_Paulo')).toBe(
      '1991-01-15T14:00:00.000Z',
    );
  });

  it('Sudeste fora do horário de verão (jul/1991, UTC−3)', () => {
    expect(utc('1991-07-15', '12:00', 'America/Sao_Paulo')).toBe(
      '1991-07-15T15:00:00.000Z',
    );
  });

  it('Belém não tinha horário de verão em 1991 (UTC−3)', () => {
    expect(utc('1991-01-15', '12:00', 'America/Belem')).toBe(
      '1991-01-15T15:00:00.000Z',
    );
  });

  it('Manaus (UTC−4)', () => {
    expect(utc('1991-01-15', '12:00', 'America/Manaus')).toBe(
      '1991-01-15T16:00:00.000Z',
    );
  });

  it('mapa conferido no Maia Mechanics: 08/05/1990 06:00 em Belém', () => {
    expect(utc('1990-05-08', '06:00', 'America/Belem')).toBe(
      '1990-05-08T09:00:00.000Z',
    );
  });

  it('hora que não existe (início do horário de verão) usa o fuso de antes da mudança', () => {
    // 20/10/1991: 00:00 virou 01:00 no Sudeste
    expect(utc('1991-10-20', '00:30', 'America/Sao_Paulo')).toBe(
      '1991-10-20T03:30:00.000Z',
    );
  });

  it('hora que acontece duas vezes (fim do horário de verão) usa a primeira', () => {
    // 09/02/1992: 00:00 voltou para 23:00 do dia 08
    expect(utc('1992-02-08', '23:30', 'America/Sao_Paulo')).toBe(
      '1992-02-09T01:30:00.000Z',
    );
  });
});

describe('localDoNascimento', () => {
  it('usa o código IBGE quando existe', () => {
    expect(
      localDoNascimento({
        birthPlace: 'texto qualquer',
        birthPlaceIbge: 1501402,
      })?.nome,
    ).toBe('Belém');
  });

  it('sem código, procura o texto "Cidade-UF"', () => {
    expect(localDoNascimento({ birthPlace: 'Blumenau-SC' })?.ibge).toBe(
      4202404,
    );
  });

  it('município não encontrado → null', () => {
    expect(localDoNascimento({ birthPlace: 'Cidade Inventada-PA' })).toBeNull();
    expect(localDoNascimento({})).toBeNull();
  });
});
