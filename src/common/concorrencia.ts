/**
 * `Promise.all` com teto de execuções simultâneas. Os resultados saem na ordem
 * da entrada. No primeiro erro a promise rejeita e nenhum item novo é iniciado
 * (os que já estavam em curso terminam por conta própria).
 */
export async function mapComLimite<T, R>(
  itens: readonly T[],
  limite: number,
  fn: (item: T, indice: number) => Promise<R>,
): Promise<R[]> {
  const resultados = new Array<R>(itens.length);
  let proximo = 0;
  let falhou = false;

  const trabalhador = async () => {
    while (!falhou && proximo < itens.length) {
      const i = proximo++;
      try {
        resultados[i] = await fn(itens[i], i);
      } catch (e) {
        falhou = true;
        throw e;
      }
    }
  };

  const trabalhadores = Array.from(
    { length: Math.min(limite, itens.length) },
    trabalhador,
  );
  await Promise.all(trabalhadores);
  return resultados;
}
