import { z } from "zod";
import { stripHtmlToText } from "@/modules/content-ingestion/html-utils";
import {
  FETCH_TIMEOUT_MS,
  MAX_CONTENT_LENGTH,
  type IngestionOutcome,
} from "@/modules/content-ingestion/types";

const xOEmbedResponseSchema = z.object({
  html: z.string().min(1),
  author_name: z.string().optional(),
  author_url: z.string().optional(),
  url: z.string().optional(),
});

const X_FALLBACK_MESSAGE =
  "Não foi possível extrair automaticamente esta publicação do X (pode ser privada, removida ou bloqueada pela plataforma). Cole o texto manualmente abaixo para continuar.";

export async function extractXPost(
  url: URL,
  fetchFn: typeof fetch = fetch
): Promise<IngestionOutcome> {
  const endpoint = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url.toString())}&omit_script=true&dnt=true`;

  try {
    const response = await fetchFn(endpoint, {
      method: "GET",
      headers: {
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!response.ok) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "X_POST",
        sourceUrl: url.toString(),
        error: X_FALLBACK_MESSAGE,
      };
    }

    const json = (await response.json()) as unknown;
    const parsed = xOEmbedResponseSchema.safeParse(json);
    if (!parsed.success) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "X_POST",
        sourceUrl: url.toString(),
        error: X_FALLBACK_MESSAGE,
      };
    }

    const cleanText = stripHtmlToText(parsed.data.html);
    if (cleanText.length < 10) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "X_POST",
        sourceUrl: url.toString(),
        error: X_FALLBACK_MESSAGE,
      };
    }

    const truncated = cleanText.length > MAX_CONTENT_LENGTH;
    const finalText = truncated
      ? cleanText.slice(0, MAX_CONTENT_LENGTH)
      : cleanText;

    return {
      ok: true,
      data: {
        sourceType: "X_POST",
        sourceUrl: url.toString(),
        originalText: finalText,
        extractedText: finalText,
        metadata: {
          extractionMethod: "x_oembed",
          authorName: parsed.data.author_name ?? null,
          authorUrl: parsed.data.author_url ?? null,
          truncated,
        },
      },
    };
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      detectedType: "X_POST",
      sourceUrl: url.toString(),
      error: X_FALLBACK_MESSAGE,
    };
  }
}
