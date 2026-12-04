import "server-only";
import { getPrisma } from "@/lib/db";
import { refinePlatformContent } from "@/modules/ai-generation/generation-service";
import { getAIProvider } from "@/modules/ai-generation/provider-factory";
import type {
  RefineContentInput,
  SaveContentInput,
} from "@/modules/ai-generation/schemas";
import {
  contentAnalysisSchema,
  type ContentAnalysis,
} from "@/modules/content-analysis/schemas";
import { getUserSettings } from "@/modules/users/settings-service";

export type EditorContentVersion = {
  id: string;
  platform: string;
  title: string | null;
  content: string;
  version: number;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type SourceEditorData = {
  source: {
    id: string;
    sourceType: string;
    sourceUrl: string | null;
    originalText: string | null;
    extractedText: string | null;
    createdAt: string;
  };
  analysis: ContentAnalysis | null;
  generatedContents: EditorContentVersion[];
};

export async function getSourceEditorData(
  userId: string,
  sourceId: string
): Promise<SourceEditorData | null> {
  const prisma = getPrisma();

  const source = await prisma.contentSource.findFirst({
    where: {
      id: sourceId,
      userId,
    },
    select: {
      id: true,
      sourceType: true,
      sourceUrl: true,
      originalText: true,
      extractedText: true,
      analysisJson: true,
      createdAt: true,
      generatedContents: {
        orderBy: [{ platform: "asc" }, { version: "desc" }],
        select: {
          id: true,
          platform: true,
          title: true,
          content: true,
          version: true,
          status: true,
          createdAt: true,
          updatedAt: true,
        },
      },
    },
  });

  if (!source) {
    return null;
  }

  const parsedAnalysis = contentAnalysisSchema.safeParse(source.analysisJson);

  return {
    source: {
      id: source.id,
      sourceType: source.sourceType,
      sourceUrl: source.sourceUrl,
      originalText: source.originalText,
      extractedText: source.extractedText,
      createdAt: source.createdAt.toISOString(),
    },
    analysis: parsedAnalysis.success ? parsedAnalysis.data : null,
    generatedContents: source.generatedContents.map((item) => ({
      id: item.id,
      platform: item.platform,
      title: item.title,
      content: item.content,
      version: item.version,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
    })),
  };
}

export async function saveGeneratedContent(
  userId: string,
  contentId: string,
  input: SaveContentInput
): Promise<EditorContentVersion | null> {
  const prisma = getPrisma();

  const existing = await prisma.generatedContent.findFirst({
    where: { id: contentId, userId },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  const updated = await prisma.generatedContent.update({
    where: { id: contentId },
    data: {
      ...(input.title !== undefined ? { title: input.title || null } : {}),
      content: input.content,
      ...(input.status ? { status: input.status } : {}),
    },
    select: {
      id: true,
      platform: true,
      title: true,
      content: true,
      version: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    id: updated.id,
    platform: updated.platform,
    title: updated.title,
    content: updated.content,
    version: updated.version,
    status: updated.status,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

export async function refineGeneratedContent(
  userId: string,
  contentId: string,
  input: RefineContentInput
): Promise<EditorContentVersion | null> {
  const provider = getAIProvider();
  const prisma = getPrisma();

  const existing = await prisma.generatedContent.findFirst({
    where: { id: contentId, userId },
    select: {
      id: true,
      sourceId: true,
      platform: true,
      title: true,
      content: true,
      source: {
        select: {
          analysisJson: true,
        },
      },
    },
  });

  if (!existing) {
    return null;
  }

  const userSettings = await getUserSettings(userId);
  const language = userSettings?.defaultLanguage ?? "pt-BR";
  const parsedAnalysis = contentAnalysisSchema.safeParse(
    existing.source.analysisJson
  );

  const refined = await refinePlatformContent(provider, {
    platform: existing.platform,
    currentTitle: existing.title,
    currentContent: existing.content,
    analysis: parsedAnalysis.success ? parsedAnalysis.data : null,
    refine: input,
    language,
  });

  const latestVersion = await prisma.generatedContent.findFirst({
    where: {
      userId,
      sourceId: existing.sourceId,
      platform: existing.platform,
    },
    orderBy: { version: "desc" },
    select: { version: true },
  });

  const nextVersion = (latestVersion?.version ?? 0) + 1;

  const created = await prisma.generatedContent.create({
    data: {
      userId,
      sourceId: existing.sourceId,
      platform: existing.platform,
      title: refined.title,
      content: refined.content,
      version: nextVersion,
      status: "DRAFT",
    },
    select: {
      id: true,
      platform: true,
      title: true,
      content: true,
      version: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return {
    id: created.id,
    platform: created.platform,
    title: created.title,
    content: created.content,
    version: created.version,
    status: created.status,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}
