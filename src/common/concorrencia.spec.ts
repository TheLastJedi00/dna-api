import { mapComLimite } from './concorrencia';

/** Promise controlável: resolve/rejeita quando o teste mandar. */
function adiado<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const tique = () => new Promise((r) => setImmediate(r));

describe('mapComLimite', () => {
  it('devolve os resultados na ordem da entrada, não na de conclusão', async () => {
    const atrasos = [30, 5, 15, 1];
    const r = await mapComLimite(
      atrasos,
      2,
      (ms, i) => new Promise((res) => setTimeout(() => res(`${i}:${ms}`), ms)),
    );
    expect(r).toEqual(['0:30', '1:5', '2:15', '3:1']);
  });

  it('nunca roda mais que o limite ao mesmo tempo', async () => {
    let emCurso = 0;
    let pico = 0;
    await mapComLimite(Array.from({ length: 12 }), 3, async () => {
      emCurso++;
      pico = Math.max(pico, emCurso);
      await tique();
      emCurso--;
    });
    expect(pico).toBe(3);
  });

  it('rejeita com o primeiro erro e não inicia itens novos depois dele', async () => {
    const chamados: number[] = [];
    const tarefas = [adiado<void>(), adiado<void>(), adiado<void>()];
    const r = mapComLimite([0, 1, 2], 2, (i) => {
      chamados.push(i);
      return tarefas[i].promise;
    });
    await tique();
    expect(chamados).toEqual([0, 1]);
    tarefas[0].reject(new Error('falhou'));
    await expect(r).rejects.toThrow('falhou');
    tarefas[1].resolve();
    await tique();
    expect(chamados).toEqual([0, 1]);
  });

  it('lista vazia resolve com lista vazia', async () => {
    await expect(
      mapComLimite([], 5, () => Promise.resolve(1)),
    ).resolves.toEqual([]);
  });
});
