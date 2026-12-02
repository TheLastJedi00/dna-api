/**
 * Mensagens de validação em português, dizendo como corrigir. São as mesmas
 * do formulário do `dna` (spec 011, Estratégia 7), para que um erro da API e
 * um erro do front falem igual.
 */
export const emLista = (valores: readonly (string | number)[]) =>
  `Escolha um destes valores: ${valores.join(', ')}.`;

export const inteiroEntre = (min: number, max: number) =>
  `Use um número inteiro de ${min} a ${max}.`;

export const noFormato = (exemplo: string) =>
  `Use o formato do exemplo: ${exemplo}.`;
