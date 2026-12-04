import "server-only";
import { getOpenAIModel, getServerEnv } from "@/lib/env";
import { OpenAIProvider } from "@/modules/ai-generation/providers/openai-provider";
import {
  AINotConfiguredError,
  type AIProvider,
} from "@/modules/ai-generation/types";

export function getAIProvider(): AIProvider {
  const env = getServerEnv();
  if (!env.OPENAI_API_KEY) {
    throw new AINotConfiguredError();
  }

  return new OpenAIProvider({
    apiKey: env.OPENAI_API_KEY,
    model: getOpenAIModel(),
  });
}
