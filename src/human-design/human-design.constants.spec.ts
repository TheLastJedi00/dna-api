import {
  ASSINATURAS,
  AUTORIDADES,
  CENTROS,
  DERIVADOS_DO_TIPO_AURICO,
  PERFIS,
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
