import "server-only";
import { z } from "zod";

export type ServerEnv = {
  DATABASE_URL?: string;
  AUTH_SECRET?: string;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  ENCRYPTION_KEY?: string;
  OPENAI_API_KEY?: string;
  OPENAI_MODEL?: string;
};

function parseOptionalString(
  value: string | undefined,
  schema: z.ZodType<string>
): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) {
    return undefined;
  }
  const parsed = schema.safeParse(trimmed);
  return parsed.success ? parsed.data : undefined;
}

export function getServerEnv(): ServerEnv {
  return {
    DATABASE_URL: parseOptionalString(
      process.env.DATABASE_URL,
      z.string().min(1)
    ),
    AUTH_SECRET: parseOptionalString(
      process.env.AUTH_SECRET,
      z.string().min(16)
    ),
    BETTER_AUTH_SECRET: parseOptionalString(
      process.env.BETTER_AUTH_SECRET,
      z.string().min(16)
    ),
    BETTER_AUTH_URL: parseOptionalString(
      process.env.BETTER_AUTH_URL,
      z.string().url()
    ),
    ENCRYPTION_KEY: parseOptionalString(
      process.env.ENCRYPTION_KEY,
      z.string().min(16)
    ),
    OPENAI_API_KEY: parseOptionalString(
      process.env.OPENAI_API_KEY,
      z.string().min(1)
    ),
    OPENAI_MODEL: parseOptionalString(
      process.env.OPENAI_MODEL,
      z.string().min(1)
    ),
  };
}

export function isDatabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.DATABASE_URL);
}

export function isAuthConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.DATABASE_URL);
}

export function getAuthSecret(): string | undefined {
  const env = getServerEnv();
  return env.AUTH_SECRET ?? env.BETTER_AUTH_SECRET;
}

export function getAppBaseUrl(): string {
  const env = getServerEnv();
  if (env.BETTER_AUTH_URL) {
    return env.BETTER_AUTH_URL;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "http://localhost:3000";
}

export function isAIConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.OPENAI_API_KEY);
}

export function getOpenAIModel(): string {
  const env = getServerEnv();
  return env.OPENAI_MODEL ?? "gpt-4o-mini";
}
