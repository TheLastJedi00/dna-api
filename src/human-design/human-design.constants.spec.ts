import {
  ASSINATURAS,
  AUTORIDADES,
  CANAIS,
  CENTROS,
  CRUZES,
  DERIVADOS_DO_TIPO_AURICO,
  PERFIS,
  PORTOES_DO_QUARTO,
  QUARTOS_DE_CRUZ,
  TEMAS_DO_NAO_SER,
  TIPOS_AURICOS,
} from './human-design.constants';

/**
 * Spec 011: as listas fechadas do Desenho Humano são a fonte única do
 * `@IsIn` e do script de repopulação. O mapa do tipo áurico cobre todos os
 * tipos e só aponta para valores que as próprias listas aceitam.
 */
describe('human-design.constants', () => {
  it('lista as 7 autoridades', () => {
    expect(AUTORIDADES).toEqual([
      'Emocional',
      'Sacral',
      'Esplênica',
      'Ego',
      'Autoprojetada',
      'Mental',
      'Lunar',
    ]);
  });

  it('lista os 12 perfis no formato n/n', () => {
    expect(PERFIS).toHaveLength(12);
    PERFIS.forEach((perfil) => expect(perfil).toMatch(/^[1-6]\/[1-6]$/));
  });

  it('lista os 9 centros na ordem da grade, sem repetir', () => {
    expect(CENTROS).toEqual([
      'Cabeça',
      'Ajna',
      'Garganta',
      'G',
      'Coração',
      'Sacral',
      'Plexo Solar',
      'Baço',
      'Raiz',
    ]);
  });

  it('deriva assinatura e tema do não-ser para todo tipo áurico', () => {
    expect(Object.keys(DERIVADOS_DO_TIPO_AURICO).sort()).toEqual(
      [...TIPOS_AURICOS].sort(),
    );
    Object.values(DERIVADOS_DO_TIPO_AURICO).forEach((derivado) => {
      expect(ASSINATURAS).toContain(derivado.assinatura);
      expect(TEMAS_DO_NAO_SER).toContain(derivado.tema_do_nao_ser);
    });
  });

  it.each([
    ['Geradora', 'Satisfação', 'Frustração'],
    ['Geradora Manifestante', 'Satisfação', 'Frustração'],
    ['Projetora', 'Sucesso', 'Amargura'],
    ['Manifestadora', 'Paz', 'Raiva'],
    ['Refletora', 'Surpresa', 'Decepção'],
  ])('%s → %s / %s', (tipo, assinatura, temaDoNaoSer) => {
    expect(
      DERIVADOS_DO_TIPO_AURICO[tipo as (typeof TIPOS_AURICOS)[number]],
    ).toEqual({ assinatura, tema_do_nao_ser: temaDoNaoSer });
  });
});

describe('tabelas da spec 012 (Estratégia 9)', () => {
  it('192 cruzes: 64 portões × 3 ângulos, sem nome vazio', () => {
    expect(Object.keys(CRUZES)).toHaveLength(64);
    for (const nomes of Object.values(CRUZES)) {
      expect(nomes).toHaveLength(3);
      nomes.forEach((nome) => expect(nome).toMatch(/^(da|do|das|dos|de) \S/));
    }
  });

  it('cada cruz de ângulo esquerdo serve a exatamente dois portões', () => {
    const contagem = new Map<string, number>();
    Object.values(CRUZES).forEach(([, , esquerdo]) =>
      contagem.set(esquerdo, (contagem.get(esquerdo) ?? 0) + 1),
    );
    expect([...contagem.values()].every((n) => n === 2)).toBe(true);
    expect(contagem.size).toBe(32);
  });

  it('36 canais, com o menor portão primeiro e nome "Canal …"', () => {
    expect(Object.keys(CANAIS)).toHaveLength(36);
    for (const [id, nome] of Object.entries(CANAIS)) {
      const [a, b] = id.split('-').map(Number);
      expect(a).toBeLessThan(b);
      expect(nome).toMatch(/^Canal (da|do|das|dos|de) \S/);
    }
  });

  it('os 4 quartos dividem os 64 portões, 16 em cada', () => {
    const todos = Object.values(PORTOES_DO_QUARTO).flat();
    expect(Object.values(PORTOES_DO_QUARTO).map((p) => p.length)).toEqual([
      16, 16, 16, 16,
    ]);
    expect(new Set(todos).size).toBe(64);
    expect(Object.keys(PORTOES_DO_QUARTO)).toEqual([...QUARTOS_DE_CRUZ]);
  });
});
