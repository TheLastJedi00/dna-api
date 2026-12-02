/**
 * Mensagens de validação em português, dizendo como corrigir. São as mesmas
 * do formulário do `dna` (spec 011, Estratégia 7), para que um erro da API e
 * um erro do front falem igual.
 *
 * Começam por `$property:` porque o `ValidationPipe` só prefixa o caminho do
 * pai (`ciclos_de_vida.2.`): sem o token, a resposta não diria qual campo
 * errou.
 */
export const emLista = (valores: readonly (string | number)[]) =>
  `$property: escolha um destes valores: ${valores.join(', ')}.`;

export const inteiroEntre = (min: number, max: number) =>
  `$property: use um número inteiro de ${min} a ${max}.`;

export const noFormato = (exemplo: string) =>
  `$property: use o formato do exemplo: ${exemplo}.`;
