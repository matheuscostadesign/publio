type RateLimitEntry = {
  timestamps: number[];
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
}) {
  const store = new Map<string, RateLimitEntry>();

  return {
    check(key: string, now = Date.now()): RateLimitResult {
      const windowStart = now - options.windowMs;
      const existing = store.get(key);
      const validTimestamps = existing
        ? existing.timestamps.filter((ts) => ts > windowStart)
        : [];

      if (validTimestamps.length >= options.maxRequests) {
        const oldest = validTimestamps[0] ?? now;
        store.set(key, { timestamps: validTimestamps });
        return {
          allowed: false,
          remaining: 0,
          resetAt: oldest + options.windowMs,
        };
      }

      validTimestamps.push(now);
      store.set(key, { timestamps: validTimestamps });

      return {
        allowed: true,
        remaining: Math.max(0, options.maxRequests - validTimestamps.length),
        resetAt: validTimestamps[0] + options.windowMs,
      };
    },
    reset(key?: string) {
      if (key) {
        store.delete(key);
        return;
      }
      store.clear();
    },
  };
}
