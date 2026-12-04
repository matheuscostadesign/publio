import { describe, expect, it } from "vitest";
import { ingestContent } from "@/modules/content-ingestion/ingestion-service";

describe("content-ingestion", () => {
  it("aceita texto manual com tamanho válido", async () => {
    const result = await ingestContent({
      rawInput:
        "Compartilhar aprendizados reais de engenharia gera mais confiança do que textos genéricos.",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sourceType).toBe("MANUAL_TEXT");
      expect(result.data.sourceUrl).toBeNull();
      expect(result.data.metadata.extractionMethod).toBe("manual");
    }
  });

  it("rejeita texto manual muito curto", async () => {
    const result = await ingestContent({ rawInput: "Curto demais" });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fallbackToManual).toBe(false);
    }
  });

  it("extrai publicação do X via oEmbed quando disponível", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          html: "<blockquote class='twitter-tweet'><p>Construir um produto enxuto exige dizer não para dezenas de ideias boas.</p></blockquote>",
          author_name: "Autor Teste",
          author_url: "https://x.com/autorteste",
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );

    const result = await ingestContent(
      { rawInput: "https://x.com/autorteste/status/1845678901234567890" },
      mockFetch
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sourceType).toBe("X_POST");
      expect(result.data.metadata.extractionMethod).toBe("x_oembed");
      expect(result.data.extractedText).toContain("Construir um produto enxuto");
    }
  });

  it("oferece fallback manual quando o oEmbed do X falha", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(null, { status: 404 });

    const result = await ingestContent(
      { rawInput: "https://x.com/autorteste/status/1845678901234567890" },
      mockFetch
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fallbackToManual).toBe(true);
      expect(result.detectedType).toBe("X_POST");
      expect(result.sourceUrl).toBe(
        "https://x.com/autorteste/status/1845678901234567890"
      );
    }
  });

  it("extrai artigo HTML público e oferece fallback em erro 403", async () => {
    const okFetch: typeof fetch = async () =>
      new Response(
        "<html><head><title>Guia de Produto</title></head><body><article><p>Escrever com clareza acelera decisões técnicas em equipes distribuídas e reduz retrabalho no dia a dia.</p></article></body></html>",
        { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }
      );

    const okResult = await ingestContent(
      { rawInput: "https://example.com/artigo" },
      okFetch
    );

    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.data.sourceType).toBe("ARTICLE");
      expect(okResult.data.extractedText).toContain("Guia de Produto");
    }

    const blockedFetch: typeof fetch = async () =>
      new Response("Forbidden", { status: 403 });

    const fallbackResult = await ingestContent(
      { rawInput: "https://example.com/artigo-fechado" },
      blockedFetch
    );

    expect(fallbackResult.ok).toBe(false);
    if (!fallbackResult.ok) {
      expect(fallbackResult.fallbackToManual).toBe(true);
      expect(fallbackResult.detectedType).toBe("ARTICLE");
    }
  });

  it("bloqueia redirect SSRF para endereço privado", async () => {
    const ssrfRedirectFetch: typeof fetch = async () =>
      new Response(null, {
        status: 302,
        headers: { location: "http://127.0.0.1:8080/internal" },
      });

    const result = await ingestContent(
      { rawInput: "https://example.com/redirect" },
      ssrfRedirectFetch
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fallbackToManual).toBe(false);
    }
  });

  it("aceita fallback manual preservando a URL original", async () => {
    const result = await ingestContent({
      rawInput: "https://x.com/autorteste/status/1845678901234567890",
      manualText:
        "Texto colado manualmente pelo usuário após bloqueio de extração automática.",
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.sourceType).toBe("X_POST");
      expect(result.data.sourceUrl).toBe(
        "https://x.com/autorteste/status/1845678901234567890"
      );
      expect(result.data.metadata.extractionMethod).toBe("manual_fallback");
    }
  });
});
