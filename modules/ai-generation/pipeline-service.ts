import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { generatePlatformContent } from "@/modules/ai-generation/generation-service";
import { getAIProvider } from "@/modules/ai-generation/provider-factory";
import type { ProcessContentInput } from "@/modules/ai-generation/schemas";
import { analyzeSourceContent } from "@/modules/content-analysis/analysis-service";
import type { ContentAnalysis } from "@/modules/content-analysis/schemas";
import { ingestContent } from "@/modules/content-ingestion/ingestion-service";
import type { IngestionOutcome } from "@/modules/content-ingestion/types";
import { getUserSettings } from "@/modules/users/settings-service";

export type PipelineProcessResult =
  | {
      ok: true;
      sourceId: string;
      jobId: string;
      analysis: ContentAnalysis;
      generatedContents: {
        id: string;
        platform: string;
        title: string | null;
        content: string;
        version: number;
        status: string;
      }[];
    }
  | {
      ok: false;
      outcome: Extract<IngestionOutcome, { ok: false }>;
    };

export type PublicPipelineProcessResult =
  | {
      ok: true;
      source: {
        sourceType: string;
        sourceUrl: string | null;
        extractedText: string;
      };
      analysis: ContentAnalysis;
      generatedContent: {
        platform: string;
        title: string;
        content: string;
      };
    }
  | {
      ok: false;
      outcome: Extract<IngestionOutcome, { ok: false }>;
    };

export async function processPublicContentPipeline(
  input: ProcessContentInput
): Promise<PublicPipelineProcessResult> {
  const provider = getAIProvider();
  const language = input.language ?? "pt-BR";
  const tone = input.tone ?? "profissional";

  const outcome = await ingestContent({
    rawInput: input.rawInput,
    manualText: input.manualText,
  });

  if (!outcome.ok) {
    return { ok: false, outcome };
  }

  const ingested = outcome.data;
  const analysis = await analyzeSourceContent(provider, {
    extractedText: ingested.extractedText,
    sourceType: ingested.sourceType,
    language,
  });

  const targetPlatform = input.platforms[0] ?? "LINKEDIN";
  const generated = await generatePlatformContent(provider, {
    platform: targetPlatform,
    analysis,
    extractedText: ingested.extractedText,
    language,
    tone,
  });

  return {
    ok: true,
    source: {
      sourceType: ingested.sourceType,
      sourceUrl: ingested.sourceUrl,
      extractedText: ingested.extractedText,
    },
    analysis,
    generatedContent: {
      platform: targetPlatform,
      title: generated.title,
      content: generated.content,
    },
  };
}

export async function processContentPipeline(
  userId: string,
  input: ProcessContentInput
): Promise<PipelineProcessResult> {
  const provider = getAIProvider();
  const prisma = getPrisma();

  const userSettings = await getUserSettings(userId);
  const language = input.language ?? userSettings?.defaultLanguage ?? "pt-BR";
  const tone = input.tone ?? userSettings?.defaultTone ?? "profissional";

  const outcome = await ingestContent({
    rawInput: input.rawInput,
    manualText: input.manualText,
  });

  if (!outcome.ok) {
    return { ok: false, outcome };
  }

  const ingested = outcome.data;

  const source = await prisma.contentSource.create({
    data: {
      userId,
      sourceType: ingested.sourceType,
      sourceUrl: ingested.sourceUrl,
      originalText: ingested.originalText,
      extractedText: ingested.extractedText,
      metadata: ingested.metadata as unknown as Prisma.InputJsonValue,
    },
    select: { id: true },
  });

  const job = await prisma.contentJob.create({
    data: {
      userId,
      sourceId: source.id,
      status: "PROCESSING",
    },
    select: { id: true },
  });

  try {
    const analysis = await analyzeSourceContent(provider, {
      extractedText: ingested.extractedText,
      sourceType: ingested.sourceType,
      language,
    });

    await prisma.contentSource.update({
      where: { id: source.id },
      data: {
        analysisJson: analysis as unknown as Prisma.InputJsonValue,
      },
    });

    const createdContents = [];
    for (const platform of input.platforms) {
      const generated = await generatePlatformContent(provider, {
        platform,
        analysis,
        extractedText: ingested.extractedText,
        language,
        tone,
      });

      const saved = await prisma.generatedContent.create({
        data: {
          userId,
          sourceId: source.id,
          platform,
          title: generated.title,
          content: generated.content,
          version: 1,
          status: "DRAFT",
        },
        select: {
          id: true,
          platform: true,
          title: true,
          content: true,
          version: true,
          status: true,
        },
      });

      createdContents.push(saved);
    }

    await prisma.contentJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
      },
    });

    return {
      ok: true,
      sourceId: source.id,
      jobId: job.id,
      analysis,
      generatedContents: createdContents,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Falha ao processar conteúdo com IA.";

    await prisma.contentJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        errorMessage: message,
        completedAt: new Date(),
      },
    });

    logger.error("Erro no pipeline de processamento de conteúdo", {
      userId,
      sourceId: source.id,
      jobId: job.id,
      error: message,
    });

    throw error;
  }
}
