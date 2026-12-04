const SENSITIVE_KEYS = new Set([
  "password",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "secret",
  "authorization",
  "apikey",
  "encryptionkey",
]);

function sanitizeMeta(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeMeta);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = sanitizeMeta(item);
      }
    }
    return out;
  }
  return value;
}

function writeLog(
  level: "info" | "warn" | "error",
  message: string,
  meta?: Record<string, unknown>
) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta ? { meta: sanitizeMeta(meta) } : {}),
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.info(line);
}

export const logger = {
  info: (message: string, meta?: Record<string, unknown>) =>
    writeLog("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) =>
    writeLog("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) =>
    writeLog("error", message, meta),
};
