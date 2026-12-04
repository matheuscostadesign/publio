import { buildAnalysisPrompt } from "@/modules/content-analysis/analysis-prompt";
import {
  contentAnalysisSchema,
  type ContentAnalysis,
} from "@/modules/content-analysis/schemas";
import type { AIProvider } from "@/modules/ai-generation/types";

export async function analyzeSourceContent(
  provider: AIProvider,
  input: {
    extractedText: string;
    sourceType: string;
    language: string;
  }
): Promise<ContentAnalysis> {
  const { systemPrompt, userPrompt } = buildAnalysisPrompt(input);

  return provider.generateStructured({
    systemPrompt,
    userPrompt,
    schema: contentAnalysisSchema,
    temperature: 0.2,
  });
}
