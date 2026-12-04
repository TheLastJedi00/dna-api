import {
  municipioPorIbge,
  municipioPorTexto,
  municipiosDaUf,
  UFS,
} from './municipios';

describe('municipios', () => {
  it('tem os 5.571 municípios nas 27 UFs', () => {
    const total = UFS.reduce((soma, uf) => soma + municipiosDaUf(uf).length, 0);
    expect(UFS).toHaveLength(27);
    expect(total).toBe(5571);
  });

  it('lista a UF em ordem alfabética', () => {
    const nomes = municipiosDaUf('AP').map((m) => m.nome);
    expect(nomes).toEqual(
      [...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    );
    expect(nomes).toContain('Macapá');
  });

  it('UF desconhecida devolve lista vazia', () => {
    expect(municipiosDaUf('XX')).toEqual([]);
  });

  it('acha pelo código IBGE com coordenadas e fuso IANA', () => {
    expect(municipioPorIbge(1501402)).toEqual({
      ibge: 1501402,
      nome: 'Belém',
      uf: 'PA',
      latitude: -1.4554,
      longitude: -48.4898,
      fuso: 'America/Belem',
    });
    expect(municipioPorIbge(9999999)).toBeNull();
  });

  it.each([
    [3550308, 'America/Sao_Paulo'], // São Paulo
    [1302603, 'America/Manaus'], // Manaus
    [1301407, 'America/Eirunepe'], // Eirunepé (oeste do AM)
    [2605459, 'America/Noronha'], // Fernando de Noronha
    [2611606, 'America/Recife'], // Recife
    [2927408, 'America/Bahia'], // Salvador
    [5103403, 'America/Cuiaba'], // Cuiabá
    [5002704, 'America/Campo_Grande'], // Campo Grande
    [1721000, 'America/Araguaina'], // Palmas
    [2304400, 'America/Fortaleza'], // Fortaleza
    [2704302, 'America/Maceio'], // Maceió
    [1200401, 'America/Rio_Branco'], // Rio Branco
    [1100205, 'America/Porto_Velho'], // Porto Velho
    [1400100, 'America/Boa_Vista'], // Boa Vista
  ])('IBGE %i fica no fuso %s', (ibge, fuso) => {
    expect(municipioPorIbge(ibge)?.fuso).toBe(fuso);
  });
});

describe('municipioPorTexto (cadastros antigos, "Cidade-UF")', () => {
  it.each([
    ['Belém-PA', 1501402],
    ['belem-pa', 1501402],
    ['BELÉM - PA', 1501402],
    ['Belém/PA', 1501402],
    ['Belém, PA', 1501402],
    ['  Belém-PA  ', 1501402],
    ['Embu-Guaçu-SP', 3515103],
    ['Sao Paulo-SP', 3550308],
  ])('%p → IBGE %i', (texto, ibge) => {
    expect(municipioPorTexto(texto)?.ibge).toBe(ibge);
  });

  it.each([
    [undefined],
    [''],
    ['Belém'],
    ['Cidade Inventada-PA'],
    ['Belém-XX'],
    ['Belém-SP'],
  ])('%p → null', (texto) => {
    expect(municipioPorTexto(texto as string)).toBeNull();
  });
});
