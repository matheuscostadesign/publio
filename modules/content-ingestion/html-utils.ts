const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  laquo: "«",
  raquo: "»",
};

export function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g,
    (full, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) {
        const code = Number.parseInt(entity.slice(2), 16);
        return Number.isFinite(code) ? String.fromCodePoint(code) : full;
      }
      if (entity.startsWith("#")) {
        const code = Number.parseInt(entity.slice(1), 10);
        return Number.isFinite(code) ? String.fromCodePoint(code) : full;
      }
      return NAMED_ENTITIES[entity] ?? full;
    }
  );
}

export function normalizePlainText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function stripHtmlToText(html: string): string {
  const withoutNoise = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, " ")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, " ")
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, " ")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, " ")
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, " ")
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, " ")
    .replace(/<header\b[^<]*(?:(?!<\/header>)<[^<]*)*<\/header>/gi, " ");

  const withLineBreaks = withoutNoise
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|blockquote|section|article|tr)>/gi, "\n");

  const stripped = withLineBreaks.replace(/<[^>]+>/g, " ");
  return normalizePlainText(decodeHtmlEntities(stripped));
}

function extractTagContent(html: string, tagName: string): string | null {
  const regex = new RegExp(
    `<${tagName}\\b[^>]*>([\\s\\S]*?)<\\/${tagName}>`,
    "i"
  );
  const match = regex.exec(html);
  return match?.[1] ?? null;
}

function extractMetaContent(html: string, names: string[]): string | null {
  const metaTags = html.match(/<meta\b[^>]*>/gi) ?? [];
  for (const tag of metaTags) {
    const keyMatch = /\b(?:name|property)=["']([^"']+)["']/i.exec(tag);
    if (!keyMatch) {
      continue;
    }
    const key = keyMatch[1].toLowerCase();
    if (!names.includes(key)) {
      continue;
    }
    const contentMatch = /\bcontent=["']([^"']*)["']/i.exec(tag);
    if (contentMatch?.[1]) {
      return normalizePlainText(decodeHtmlEntities(contentMatch[1]));
    }
  }
  return null;
}

export function extractArticleFromHtml(html: string): {
  title: string | null;
  description: string | null;
  bodyText: string;
} {
  const rawTitle =
    extractMetaContent(html, ["og:title", "twitter:title"]) ??
    extractTagContent(html, "title");
  const title = rawTitle ? stripHtmlToText(rawTitle) : null;

  const description = extractMetaContent(html, [
    "description",
    "og:description",
    "twitter:description",
  ]);

  const primaryBlock =
    extractTagContent(html, "article") ??
    extractTagContent(html, "main") ??
    extractTagContent(html, "body") ??
    html;

  const bodyText = stripHtmlToText(primaryBlock);

  return {
    title: title || null,
    description: description || null,
    bodyText,
  };
}
