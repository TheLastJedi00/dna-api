import { autoridadeDe, perfilDe, tipoAuricoDe } from './tipo';
import { canaisDefinidos, centrosDefinidos } from './bodygraph';

const mapa = (...portoes: number[]) => {
  const canais = canaisDefinidos(new Set(portoes));
  const definidos = centrosDefinidos(canais);
  const tipo = tipoAuricoDe(definidos, canais);
  return { tipo, autoridade: autoridadeDe(tipo, definidos, canais) };
};

describe('tipo áurico e autoridade', () => {
  it.each([
    // [portões, tipo, autoridade]
    [[], 'Refletora', 'Lunar'],
    [[3, 60], 'Geradora', 'Sacral'],
    [[34, 20], 'Geradora Manifestante', 'Sacral'],
    [[3, 60, 19, 49, 12, 22], 'Geradora Manifestante', 'Emocional'], // raiz → plexo → garganta
    [[3, 60, 6, 59], 'Geradora', 'Emocional'],
    [[21, 45], 'Manifestadora', 'Ego'],
    [[12, 22], 'Manifestadora', 'Emocional'],
    [[16, 48], 'Projetora', 'Esplênica'],
    [[25, 51], 'Projetora', 'Ego'],
    [[13, 33, 23, 43], 'Projetora', 'Autoprojetada'], // mapa real de 12/08/2000
    [[4, 63], 'Projetora', 'Mental'],
    [[23, 43], 'Projetora', 'Mental'],
    // mapa do Maia Mechanics (08/05/1990): 4-63, 7-31, 13-33, 19-49, 24-61
    [[4, 63, 7, 31, 13, 33, 19, 49, 24, 61], 'Projetora', 'Emocional'],
  ])('%p → %s, %s', (portoes, tipo, autoridade) => {
    expect(mapa(...portoes)).toEqual({ tipo, autoridade });
  });
});

describe('perfil', () => {
  it('linha do Sol da Personalidade / linha do Sol do Desenho', () => {
    expect(perfilDe(2, 4)).toBe('2/4');
    expect(perfilDe(5, 1)).toBe('5/1');
  });
});
