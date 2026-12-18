import { GoogleGenAI } from '@google/genai';
import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { z } from 'zod';
import { Topic } from '../entities/supply.entity';

@Injectable()
export class GeminiProvider {
  private readonly model = process.env.GEMINI_MODEL ?? 'gemini-3-flash-preview';
  private readonly ai: GoogleGenAI;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new Error(
        'GEMINI_API_KEY (ou GOOGLE_API_KEY) não configurada no ambiente.',
      );
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  topicSchema = z.object({
    title: z.string().describe('Nome do respectivo tópico'),
    items: z.array(z.string().describe('Item do array de itens desse tópico')),
  });

  topicArraySchema = z.array(this.topicSchema);

  /** Tentativas por chamada quando o Gemini responde 429 (cota). */
  private readonly maxTentativas = 3;
  /** Espera antes da 2ª e da 3ª tentativa. */
  private readonly esperaEntreTentativasMs = [2_000, 5_000];

  private esperar(ms: number) {
    return new Promise<void>((resolve) => setTimeout(resolve, ms));
  }

  private ehErroDeCota(e: unknown): boolean {
    const { status, message } = (e ?? {}) as {
      status?: number;
      message?: string;
    };
    return (
      status === 429 ||
      !!message?.includes('429') ||
      !!message?.includes('quota')
    );
  }

  /**
   * Chama o Gemini repetindo em 429: a geração de um pilar inteiro faz várias
   * chamadas em paralelo e pode bater na cota por minuto.
   */
  private async generateContentComRetry(content: string) {
    for (let tentativa = 1; ; tentativa++) {
      try {
        return await this.ai.models.generateContent({
          model: this.model,
          contents: content,
          config: {
            responseMimeType: 'application/json',
            responseJsonSchema: this.topicArraySchema,
          },
        });
      } catch (e) {
        if (!this.ehErroDeCota(e) || tentativa >= this.maxTentativas) throw e;
        Logger.warn(
          `Gemini 429, nova tentativa (${tentativa + 1}/${this.maxTentativas})`,
          'GeminiProvider',
        );
        await this.esperar(this.esperaEntreTentativasMs[tentativa - 1]);
      }
    }
  }

  async generateTopics(content: string) {
    try {
      const response = await this.generateContentComRetry(content);
      const responseData = response.text;
      if (!responseData) {
        throw new Error('[Gemini Provider] Nenhuma resposta encontrada');
      }
      const json: any[] = JSON.parse(responseData);
      const topics: Topic[] = json.map((data) => new Topic(data));
      return topics;
    } catch (e: any) {
      Logger.error(
        `Erro na API do Gemini: ${e.message}`,
        e.stack,
        'GeminiProvider',
      );

      // Erro de Cota (429)
      if (this.ehErroDeCota(e)) {
        throw new HttpException(
          'A Inteligência Artificial está sobrecarregada no momento. Tente novamente em alguns segundos.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // Bad Gateway (502)
      throw new BadGatewayException(
        'Falha de comunicação com o provedor de IA.',
      );
    }
  }
}
