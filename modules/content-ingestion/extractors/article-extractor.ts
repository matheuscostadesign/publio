import { validateExternalUrl } from "@/lib/url-safety";
import {
  extractArticleFromHtml,
  normalizePlainText,
} from "@/modules/content-ingestion/html-utils";
import {
  FETCH_TIMEOUT_MS,
  MAX_CONTENT_LENGTH,
  MAX_FETCH_BYTES,
  type IngestionOutcome,
} from "@/modules/content-ingestion/types";

const MAX_REDIRECTS = 3;
const MIN_EXTRACTED_ARTICLE_LENGTH = 40;

const ARTICLE_FALLBACK_MESSAGE =
  "Não foi possível extrair o conteúdo automaticamente desta página (acesso restrito, paywall ou conteúdo dinâmico). Cole o texto do artigo manualmente abaixo para continuar.";

async function readResponseWithLimit(
  response: Response,
  maxBytes: number
): Promise<string> {
  if (!response.body) {
    const raw = await response.text();
    return raw.slice(0, maxBytes);
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (!value) {
      continue;
    }
    const remaining = maxBytes - total;
    if (remaining <= 0) {
      await reader.cancel();
      break;
    }
    if (value.byteLength > remaining) {
      chunks.push(value.subarray(0, remaining));
      total += remaining;
      await reader.cancel();
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return new TextDecoder("utf-8", { fatal: false }).decode(combined);
}

async function safeFetchWithRedirects(
  initialUrl: URL,
  fetchFn: typeof fetch
): Promise<
  | { ok: true; response: Response; finalUrl: URL }
  | { ok: false; blockedBySecurity: boolean; reason?: string }
> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetchFn(currentUrl.toString(), {
      method: "GET",
      redirect: "manual",
      headers: {
        Accept: "text/html,text/plain;q=0.9,*/*;q=0.1",
        "User-Agent": "PublioBot/1.0 (+https://publio.app)",
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) {
        return { ok: false, blockedBySecurity: false };
      }

      let resolved: URL;
      try {
        resolved = new URL(location, currentUrl);
      } catch {
        return { ok: false, blockedBySecurity: false };
      }

      const safety = validateExternalUrl(resolved.toString());
      if (!safety.valid) {
        return {
          ok: false,
          blockedBySecurity: true,
          reason: safety.reason,
        };
      }

      currentUrl = safety.url;
      continue;
    }

    return { ok: true, response, finalUrl: currentUrl };
  }

  return { ok: false, blockedBySecurity: false };
}

export async function extractArticle(
  url: URL,
  fetchFn: typeof fetch = fetch
): Promise<IngestionOutcome> {
  try {
    const fetched = await safeFetchWithRedirects(url, fetchFn);
    if (!fetched.ok) {
      if (fetched.blockedBySecurity) {
        return {
          ok: false,
          fallbackToManual: false,
          detectedType: "ARTICLE",
          sourceUrl: url.toString(),
          error:
            fetched.reason ?? "Redirecionamento bloqueado por segurança.",
        };
      }
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "ARTICLE",
        sourceUrl: url.toString(),
        error: ARTICLE_FALLBACK_MESSAGE,
      };
    }

    const { response, finalUrl } = fetched;
    if (!response.ok) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "ARTICLE",
        sourceUrl: finalUrl.toString(),
        error: ARTICLE_FALLBACK_MESSAGE,
      };
    }

    const contentType = (
      response.headers.get("content-type") ?? ""
    ).toLowerCase();

    if (
      contentType &&
      !contentType.includes("text/html") &&
      !contentType.includes("text/plain") &&
      !contentType.includes("application/xhtml+xml")
    ) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "ARTICLE",
        sourceUrl: finalUrl.toString(),
        error: ARTICLE_FALLBACK_MESSAGE,
      };
    }

    const rawBody = await readResponseWithLimit(response, MAX_FETCH_BYTES);
    const isPlain = contentType.includes("text/plain");
    const extracted = isPlain
      ? {
          title: null,
          description: null,
          bodyText: normalizePlainText(rawBody),
        }
      : extractArticleFromHtml(rawBody);

    const combinedParts = [
      extracted.title ? `Título: ${extracted.title}` : null,
      extracted.description ? `Resumo: ${extracted.description}` : null,
      extracted.bodyText,
    ].filter((part): part is string => Boolean(part && part.trim().length > 0));

    const combined = normalizePlainText(combinedParts.join("\n\n"));

    if (combined.length < MIN_EXTRACTED_ARTICLE_LENGTH) {
      return {
        ok: false,
        fallbackToManual: true,
        detectedType: "ARTICLE",
        sourceUrl: finalUrl.toString(),
        error: ARTICLE_FALLBACK_MESSAGE,
      };
    }

    const truncated = combined.length > MAX_CONTENT_LENGTH;
    const finalText = truncated
      ? combined.slice(0, MAX_CONTENT_LENGTH)
      : combined;

    return {
      ok: true,
      data: {
        sourceType: "ARTICLE",
        sourceUrl: finalUrl.toString(),
        originalText: finalText,
        extractedText: finalText,
        metadata: {
          extractionMethod: "article_html",
          title: extracted.title,
          description: extracted.description,
          truncated,
        },
      },
    };
  } catch {
    return {
      ok: false,
      fallbackToManual: true,
      detectedType: "ARTICLE",
      sourceUrl: url.toString(),
      error: ARTICLE_FALLBACK_MESSAGE,
    };
  }
}
