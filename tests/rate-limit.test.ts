import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("rate-limit", () => {
  it("permite até o limite e bloqueia excedentes dentro da janela", () => {
    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 2 });

    const r1 = limiter.check("user-1", 100);
    const r2 = limiter.check("user-1", 200);
    const r3 = limiter.check("user-1", 300);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.remaining).toBe(0);
  });

  it("libera novamente após expirar a janela de tempo", () => {
    const limiter = createRateLimiter({ windowMs: 1000, maxRequests: 1 });

    expect(limiter.check("user-2", 100).allowed).toBe(true);
    expect(limiter.check("user-2", 500).allowed).toBe(false);
    expect(limiter.check("user-2", 1200).allowed).toBe(true);
  });
});
