export type DetectedInputType = "X_POST" | "ARTICLE" | "MANUAL_TEXT";

export type UrlSafetyResult =
  | {
      valid: true;
      url: URL;
      kind: "X_POST" | "ARTICLE";
    }
  | {
      valid: false;
      reason: string;
    };

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "0.0.0.0",
  "127.0.0.1",
  "::1",
  "metadata.google.internal",
]);

const BLOCKED_SUFFIXES = [".local", ".internal", ".localhost", ".arpa"];

function parseIpv4(hostname: string): number[] | null {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (!match) {
    return null;
  }
  const parts = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4]),
  ];
  if (parts.some((n) => n < 0 || n > 255)) {
    return null;
  }
  return parts;
}

function isBlockedIpv4Parts(parts: number[]): boolean {
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) {
    return true;
  }
  if (a === 169 && b === 254) {
    return true;
  }
  if (a === 172 && b >= 16 && b <= 31) {
    return true;
  }
  if (a === 192 && b === 168) {
    return true;
  }
  if (a === 100 && b >= 64 && b <= 127) {
    return true;
  }
  if (a >= 224) {
    return true;
  }
  return false;
}

function isBlockedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::" || normalized === "::1") {
    return true;
  }
  if (
    normalized.startsWith("fe80:") ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd")
  ) {
    return true;
  }
  if (normalized.startsWith("::ffff:")) {
    const mapped = normalized.slice("::ffff:".length);
    const parts = parseIpv4(mapped);
    if (parts) {
      return isBlockedIpv4Parts(parts);
    }
    return true;
  }
  return false;
}

function isBlockedHost(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (BLOCKED_HOSTNAMES.has(clean)) {
    return true;
  }

  if (BLOCKED_SUFFIXES.some((suffix) => clean.endsWith(suffix))) {
    return true;
  }

  const ipv4Parts = parseIpv4(clean);
  if (ipv4Parts) {
    return isBlockedIpv4Parts(ipv4Parts);
  }

  if (clean.includes(":")) {
    return isBlockedIpv6(clean);
  }

  if (!clean.includes(".")) {
    return true;
  }

  return false;
}

export function isXStatusUrl(url: URL): boolean {
  const host = url.hostname.toLowerCase();
  const isXDomain =
    host === "x.com" ||
    host === "www.x.com" ||
    host === "twitter.com" ||
    host === "www.twitter.com" ||
    host === "mobile.twitter.com";

  if (!isXDomain) {
    return false;
  }

  return (
    /\/[^/]+\/status\/\d+/.test(url.pathname) ||
    /\/i\/web\/status\/\d+/.test(url.pathname)
  );
}

export function validateExternalUrl(rawUrl: string): UrlSafetyResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: "Informe uma URL válida." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "Formato de URL inválido." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      valid: false,
      reason: "Apenas URLs HTTP ou HTTPS são permitidas.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: "URLs com credenciais embutidas não são permitidas.",
    };
  }

  if (isBlockedHost(parsed.hostname)) {
    return {
      valid: false,
      reason: "Endereços locais ou privados não são permitidos.",
    };
  }

  return {
    valid: true,
    url: parsed,
    kind: isXStatusUrl(parsed) ? "X_POST" : "ARTICLE",
  };
}

export function looksLikeUrlInput(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  if (!trimmed || /\s/.test(trimmed)) {
    return false;
  }
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
}

export function detectContentInputType(rawInput: string): {
  type: DetectedInputType;
  urlCheck?: UrlSafetyResult;
} {
  const trimmed = rawInput.trim();
  if (!looksLikeUrlInput(trimmed)) {
    return { type: "MANUAL_TEXT" };
  }

  const check = validateExternalUrl(trimmed);
  if (!check.valid) {
    return { type: "ARTICLE", urlCheck: check };
  }

  return { type: check.kind, urlCheck: check };
}
