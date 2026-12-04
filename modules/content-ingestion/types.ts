export const MIN_CONTENT_LENGTH = 20;
export const MAX_CONTENT_LENGTH = 15_000;
export const MAX_FETCH_BYTES = 1_048_576;
export const FETCH_TIMEOUT_MS = 8_000;

export type IngestSourceType = "X_POST" | "ARTICLE" | "MANUAL_TEXT";

export type IngestRequest = {
  rawInput: string;
  manualText?: string;
};

export type IngestedContent = {
  sourceType: IngestSourceType;
  sourceUrl: string | null;
  originalText: string;
  extractedText: string;
  metadata: {
    extractionMethod: "x_oembed" | "article_html" | "manual" | "manual_fallback";
    title?: string | null;
    authorName?: string | null;
    authorUrl?: string | null;
    description?: string | null;
    truncated?: boolean;
  };
};

export type IngestionOutcome =
  | {
      ok: true;
      data: IngestedContent;
    }
  | {
      ok: false;
      fallbackToManual: boolean;
      detectedType: IngestSourceType;
      sourceUrl?: string;
      error: string;
    };
