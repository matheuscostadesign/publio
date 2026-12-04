import { buildRefinePrompt } from "@/modules/ai-generation/prompts/refine-prompt";
import {
  generatedPlatformContentSchema,
  type GeneratedPlatformContent,
  type RefineContentInput,
} from "@/modules/ai-generation/schemas";
import type { AIProvider } from "@/modules/ai-generation/types";
import type { ContentAnalysis } from "@/modules/content-analysis/schemas";
import { buildLinkedInGenerationPrompt } from "@/modules/platforms/linkedin";

export async function generatePlatformContent(
  provider: AIProvider,
  input: {
    platform: "LINKEDIN";
    analysis: ContentAnalysis;
    extractedText: string;
    language: string;
    tone: string;
  }
): Promise<GeneratedPlatformContent> {
  const { systemPrompt, userPrompt } = buildLinkedInGenerationPrompt({
    analysis: input.analysis,
    extractedText: input.extractedText,
    language: input.language,
    tone: input.tone,
  });

  return provider.generateStructured({
    systemPrompt,
    userPrompt,
    schema: generatedPlatformContentSchema,
    temperature: 0.6,
  });
}

export async function refinePlatformContent(
  provider: AIProvider,
  input: {
    platform: string;
    currentTitle: string | null;
    currentContent: string;
    analysis: ContentAnalysis | null;
    refine: RefineContentInput;
    language: string;
  }
): Promise<GeneratedPlatformContent> {
  const { systemPrompt, userPrompt } = buildRefinePrompt(input);

  return provider.generateStructured({
    systemPrompt,
    userPrompt,
    schema: generatedPlatformContentSchema,
    temperature: 0.65,
  });
}
