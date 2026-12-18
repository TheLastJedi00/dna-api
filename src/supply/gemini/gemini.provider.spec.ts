import { BadGatewayException, HttpException } from '@nestjs/common';
import { GeminiProvider } from './gemini.provider';

/**
 * Fix do timeout na geração: com os módulos em paralelo, o Gemini pode
 * responder 429. A chamada é repetida (com espera curta) antes de desistir.
 */
describe('GeminiProvider — retry em 429', () => {
  let provider: GeminiProvider;
  let generateContent: jest.Mock;
  const ok = { text: JSON.stringify([{ title: 't', items: ['i'] }]) };
  const erro429 = Object.assign(new Error('429 RESOURCE_EXHAUSTED'), {
    status: 429,
  });

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'chave-de-teste';
    provider = new GeminiProvider();
    generateContent = jest.fn();
    const interno = provider as unknown as Record<string, unknown>;
    interno.ai = { models: { generateContent } };
    // Sem espera real entre as tentativas.
    interno.esperar = jest.fn().mockResolvedValue(undefined);
  });

  it('repete após 429 e devolve os tópicos quando a nova tentativa dá certo', async () => {
    generateContent.mockRejectedValueOnce(erro429).mockResolvedValueOnce(ok);
    const topics = await provider.generateTopics('prompt');
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(topics).toHaveLength(1);
  });

  it('desiste após 3 tentativas com 429 e devolve 429 ao cliente', async () => {
    generateContent.mockRejectedValue(erro429);
    const r = provider.generateTopics('prompt');
    await expect(r).rejects.toBeInstanceOf(HttpException);
    await expect(r).rejects.toMatchObject({ status: 429 });
    expect(generateContent).toHaveBeenCalledTimes(3);
  });

  it('não repete em erro que não é de cota', async () => {
    generateContent.mockRejectedValue(new Error('boom'));
    await expect(provider.generateTopics('prompt')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});
