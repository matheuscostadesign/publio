import { detectContentInputType } from "@/lib/url-safety";
import { normalizePlainText } from "@/modules/content-ingestion/html-utils";
import { extractArticle } from "@/modules/content-ingestion/extractors/article-extractor";
import { extractXPost } from "@/modules/content-ingestion/extractors/x-extractor";
import {
  MAX_CONTENT_LENGTH,
  MIN_CONTENT_LENGTH,
  type IngestRequest,
  type IngestionOutcome,
} from "@/modules/content-ingestion/types";

export async function ingestContent(
  input: IngestRequest,
  fetchFn: typeof fetch = fetch
): Promise<IngestionOutcome> {
  const rawInput = input.rawInput.trim();
  const manualText = input.manualText
    ? normalizePlainText(input.manualText)
    : undefined;

  if (manualText !== undefined && manualText.length > 0) {
    const detection = detectContentInputType(rawInput);
    const validUrl =
      detection.urlCheck && detection.urlCheck.valid
        ? detection.urlCheck.url.toString()
        : null;
    const sourceType = validUrl
      ? detection.type
      : "MANUAL_TEXT";

    if (manualText.length < MIN_CONTENT_LENGTH) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: sourceType,
        sourceUrl: validUrl ?? undefined,
        error: `O texto colado deve ter pelo menos ${MIN_CONTENT_LENGTH} caracteres.`,
      };
    }

    const truncated = manualText.length > MAX_CONTENT_LENGTH;
    const bounded = truncated
      ? manualText.slice(0, MAX_CONTENT_LENGTH)
      : manualText;

    return {
      ok: true,
      data: {
        sourceType,
        sourceUrl: validUrl,
        originalText: bounded,
        extractedText: bounded,
        metadata: {
          extractionMethod: validUrl ? "manual_fallback" : "manual",
          truncated,
        },
      },
    };
  }

  const detection = detectContentInputType(rawInput);

  if (detection.type === "MANUAL_TEXT") {
    const normalized = normalizePlainText(rawInput);
    if (normalized.length < MIN_CONTENT_LENGTH) {
      return {
        ok: false,
        fallbackToManual: false,
        detectedType: "MANUAL_TEXT",
        error: `Informe pelo menos ${MIN_CONTENT_LENGTH} caracteres de texto ou cole uma URL válida.`,
      };
    }

    const truncated = normalized.length > MAX_CONTENT_LENGTH;
    const bounded = truncated
      ? normalized.slice(0, MAX_CONTENT_LENGTH)
      : normalized;

    return {
      ok: true,
      data: {
        sourceType: "MANUAL_TEXT",
        sourceUrl: null,
        originalText: bounded,
        extractedText: bounded,
        metadata: {
          extractionMethod: "manual",
          truncated,
        },
      },
    };
  }

  if (!detection.urlCheck || !detection.urlCheck.valid) {
    return {
      ok: false,
      fallbackToManual: false,
      detectedType: detection.type,
      error:
        detection.urlCheck?.reason ?? "A URL informada não é válida ou segura.",
    };
  }

  if (detection.urlCheck.kind === "X_POST") {
    return extractXPost(detection.urlCheck.url, fetchFn);
  }

  return extractArticle(detection.urlCheck.url, fetchFn);
}
