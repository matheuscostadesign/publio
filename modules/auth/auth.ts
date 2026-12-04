import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { getPrisma } from "@/lib/db";
import { getAppBaseUrl, getAuthSecret } from "@/lib/env";

type BetterAuthInstance = ReturnType<typeof createAuthInstance>;

const LOCAL_ORIGIN_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function resolveBaseOrigin(): string {
  try {
    return new URL(getAppBaseUrl()).origin;
  } catch {
    return "http://localhost:3000";
  }
}

function resolveLocalRequestOrigin(request: Request): string | null {
  const originHeader = request.headers.get("origin");
  if (originHeader && LOCAL_ORIGIN_PATTERN.test(originHeader)) {
    return originHeader;
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      const refererOrigin = new URL(refererHeader).origin;
      if (LOCAL_ORIGIN_PATTERN.test(refererOrigin)) {
        return refererOrigin;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function createAuthInstance() {
  const baseOrigin = resolveBaseOrigin();

  return betterAuth({
    database: prismaAdapter(getPrisma(), {
      provider: "postgresql",
    }),
    secret: getAuthSecret(),
    baseURL: getAppBaseUrl(),
    trustedOrigins: (request) => {
      const origins = new Set<string>([baseOrigin]);
      if (process.env.NODE_ENV !== "production" && request) {
        const localOrigin = resolveLocalRequestOrigin(request);
        if (localOrigin) {
          origins.add(localOrigin);
        }
      }
      return Array.from(origins);
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
    },
    plugins: [nextCookies()],
  });
}

const globalForAuth = globalThis as unknown as {
  publioAuth?: BetterAuthInstance;
};

let moduleAuth: BetterAuthInstance | undefined;

export function getAuth(): BetterAuthInstance {
  if (process.env.NODE_ENV !== "production") {
    if (!moduleAuth) {
      moduleAuth = createAuthInstance();
    }
    return moduleAuth;
  }

  if (!globalForAuth.publioAuth) {
    globalForAuth.publioAuth = createAuthInstance();
  }
  return globalForAuth.publioAuth;
}
