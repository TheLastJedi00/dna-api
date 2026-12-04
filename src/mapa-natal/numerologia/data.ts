/** Dia, mês e ano de uma data `aaaa-mm-dd`. */
export function partesDaData(data: string) {
  const [ano, mes, dia] = data.split('-').map(Number);
  return { dia, mes, ano };
}
