import "server-only";
import OpenAI from "openai";
import type { z } from "zod";
import {
  AIProviderError,
  type AIProvider,
} from "@/modules/ai-generation/types";

export class OpenAIProvider implements AIProvider {
  readonly name = "openai";
  readonly model: string;
  private readonly client: OpenAI;

  constructor(options: { apiKey: string; model: string }) {
    this.model = options.model;
    this.client = new OpenAI({
      apiKey: options.apiKey,
      timeout: 30_000,
      maxRetries: 1,
    });
  }

  async generateStructured<T>(request: {
    systemPrompt: string;
    userPrompt: string;
    schema: z.ZodType<T>;
    temperature?: number;
  }): Promise<T> {
    let rawContent: string | null = null;

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        temperature: request.temperature ?? 0.5,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: request.systemPrompt },
          { role: "user", content: request.userPrompt },
        ],
      });

      rawContent = completion.choices[0]?.message?.content ?? null;
    } catch (error) {
      if (error instanceof OpenAI.AuthenticationError) {
        throw new AIProviderError(
          "A chave OPENAI_API_KEY foi recusada pelo provedor.",
          503,
          false
        );
      }
      if (error instanceof OpenAI.RateLimitError) {
        throw new AIProviderError(
          "Limite de requisições ou cota do provedor de IA atingido. Tente novamente em instantes.",
          429,
          true
        );
      }
      if (error instanceof OpenAI.APIConnectionError) {
        throw new AIProviderError(
          "Não foi possível conectar ao provedor de IA.",
          502,
          true
        );
      }
      if (error instanceof OpenAI.APIError) {
        throw new AIProviderError(
          "O provedor de IA retornou um erro ao processar a solicitação.",
          error.status ?? 502,
          true
        );
      }
      throw new AIProviderError(
        "Erro inesperado ao consultar o provedor de IA.",
        502,
        true
      );
    }

    if (!rawContent) {
      throw new AIProviderError(
        "O provedor de IA retornou uma resposta vazia.",
        502,
        true
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      throw new AIProviderError(
        "A resposta da IA não veio em formato JSON válido.",
        502,
        true
      );
    }

    const validated = request.schema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AIProviderError(
        "A resposta da IA não atendeu à estrutura esperada.",
        502,
        true
      );
    }

    return validated.data;
  }
}
