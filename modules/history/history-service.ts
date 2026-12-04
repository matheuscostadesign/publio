import "server-only";
import type { ContentStatus, Platform } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db";

export type DashboardSummary = {
  sourcesCount: number;
  generatedCount: number;
  draftsCount: number;
  recentSources: {
    id: string;
    sourceType: string;
    sourceUrl: string | null;
    previewText: string;
    createdAt: Date;
    platforms: Platform[];
  }[];
};

export type HistoryFilterInput = {
  query?: string;
  platform?: Platform | "ALL";
  status?: ContentStatus | "ALL";
};

export type HistoryItemView = {
  id: string;
  sourceId: string;
  platform: Platform;
  title: string | null;
  preview: string;
  status: ContentStatus;
  version: number;
  sourceType: string;
  sourceUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function buildPreview(text: string | null | undefined, max = 140): string {
  if (!text) {
    return "Sem prévia disponível";
  }
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= max) {
    return normalized;
  }
  return `${normalized.slice(0, max - 1)}…`;
}

export async function getDashboardSummary(
  userId: string
): Promise<DashboardSummary> {
  const prisma = getPrisma();

  const [sourcesCount, generatedCount, draftsCount, recent] = await Promise.all(
    [
      prisma.contentSource.count({ where: { userId } }),
      prisma.generatedContent.count({ where: { userId } }),
      prisma.generatedContent.count({
        where: { userId, status: "DRAFT" },
      }),
      prisma.contentSource.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          sourceType: true,
          sourceUrl: true,
          originalText: true,
          extractedText: true,
          createdAt: true,
          generatedContents: {
            select: { platform: true },
          },
        },
      }),
    ]
  );

  return {
    sourcesCount,
    generatedCount,
    draftsCount,
    recentSources: recent.map((item) => ({
      id: item.id,
      sourceType: item.sourceType,
      sourceUrl: item.sourceUrl,
      previewText: buildPreview(item.extractedText ?? item.originalText),
      createdAt: item.createdAt,
      platforms: Array.from(
        new Set(item.generatedContents.map((entry) => entry.platform))
      ),
    })),
  };
}

export async function listUserHistory(
  userId: string,
  filters: HistoryFilterInput = {}
): Promise<HistoryItemView[]> {
  const prisma = getPrisma();
  const query = filters.query?.trim();

  const items = await prisma.generatedContent.findMany({
    where: {
      userId,
      ...(filters.platform && filters.platform !== "ALL"
        ? { platform: filters.platform }
        : {}),
      ...(filters.status && filters.status !== "ALL"
        ? { status: filters.status }
        : {}),
      ...(query
        ? {
            OR: [
              { title: { contains: query, mode: "insensitive" } },
              { content: { contains: query, mode: "insensitive" } },
              {
                source: {
                  originalText: { contains: query, mode: "insensitive" },
                },
              },
              {
                source: {
                  sourceUrl: { contains: query, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: {
      id: true,
      sourceId: true,
      platform: true,
      title: true,
      content: true,
      status: true,
      version: true,
      createdAt: true,
      updatedAt: true,
      source: {
        select: {
          sourceType: true,
          sourceUrl: true,
        },
      },
    },
  });

  return items.map((item) => ({
    id: item.id,
    sourceId: item.sourceId,
    platform: item.platform,
    title: item.title,
    preview: buildPreview(item.content, 180),
    status: item.status,
    version: item.version,
    sourceType: item.source.sourceType,
    sourceUrl: item.source.sourceUrl,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  }));
}
