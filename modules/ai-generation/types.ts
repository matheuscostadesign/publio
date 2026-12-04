import type { z } from "zod";

export class AINotConfiguredError extends Error {
  constructor() {
    super(
      "Chave da API de IA não configurada. Defina OPENAI_API_KEY no arquivo .env para habilitar análise e geração de conteúdo."
    );
    this.name = "AINotConfiguredError";
  }
}

export class AIProviderError extends Error {
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(message: string, statusCode = 502, retryable = true) {
    super(message);
    this.name = "AIProviderError";
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  generateStructured<T>(request: {
    systemPrompt: string;
    userPrompt: string;
    schema: z.ZodType<T>;
    temperature?: number;
  }): Promise<T>;
}
