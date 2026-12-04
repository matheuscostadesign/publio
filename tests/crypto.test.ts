import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { decryptSecret, encryptSecret } from "@/lib/crypto";

describe("crypto", () => {
  const testKey =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  it("criptografa e descriptografa corretamente com IV único por chamada", () => {
    const plain = "oauth-token-secreto-publio";
    const first = encryptSecret(plain, testKey);
    const second = encryptSecret(plain, testKey);

    expect(first).not.toBe(plain);
    expect(first).not.toBe(second);
    expect(decryptSecret(first, testKey)).toBe(plain);
    expect(decryptSecret(second, testKey)).toBe(plain);
  });

  it("falha quando o payload é adulterado", () => {
    const encrypted = encryptSecret("segredo", testKey);
    const parts = encrypted.split(":");
    const tampered = `${parts[0]}:${parts[1]}:${parts[2].slice(0, -2)}ff`;

    expect(() => decryptSecret(tampered, testKey)).toThrow();
  });

  it("falha quando ENCRYPTION_KEY não é informada ou é curta", () => {
    expect(() => encryptSecret("segredo", "curta")).toThrow();
  });
});
