import { describe, expect, it } from "vitest";
import {
  detectContentInputType,
  validateExternalUrl,
} from "@/lib/url-safety";

describe("url-safety", () => {
  it("detecta links do X (x.com e twitter.com) como X_POST", () => {
    const xResult = detectContentInputType(
      "https://x.com/usuario/status/1845678901234567890"
    );
    expect(xResult.type).toBe("X_POST");
    expect(xResult.urlCheck?.valid).toBe(true);

    const twitterResult = detectContentInputType(
      "https://twitter.com/usuario/status/1845678901234567890"
    );
    expect(twitterResult.type).toBe("X_POST");
    expect(twitterResult.urlCheck?.valid).toBe(true);
  });

  it("detecta URLs públicas de artigos como ARTICLE", () => {
    const result = detectContentInputType("https://example.com/artigo/publio");
    expect(result.type).toBe("ARTICLE");
    expect(result.urlCheck?.valid).toBe(true);
  });

  it("detecta texto livre como MANUAL_TEXT", () => {
    const result = detectContentInputType(
      "Escrevi uma thread sobre produtividade no desenvolvimento de software."
    );
    expect(result.type).toBe("MANUAL_TEXT");
    expect(result.urlCheck).toBeUndefined();
  });

  it("bloqueia endereços locais, privados e protocolos inseguros contra SSRF", () => {
    const blockedUrls = [
      "http://localhost:3000/api",
      "http://127.0.0.1:8080/admin",
      "http://10.0.0.5/internal",
      "http://172.16.0.10/secret",
      "http://192.168.1.1/router",
      "http://169.254.169.254/latest/meta-data",
      "http://[::1]:3000",
      "http://service.internal/health",
      "file:///etc/passwd",
      "https://user:pass@example.com/private",
    ];

    for (const url of blockedUrls) {
      const check = validateExternalUrl(url);
      expect(check.valid, `Esperava bloqueio para ${url}`).toBe(false);
    }
  });
});
