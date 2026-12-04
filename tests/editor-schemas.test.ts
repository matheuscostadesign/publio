import { describe, expect, it } from "vitest";
import {
  processContentInputSchema,
  refineContentInputSchema,
  saveContentInputSchema,
} from "@/modules/ai-generation/schemas";

describe("editor-schemas", () => {
  it("valida entrada de processamento com LinkedIn padrão", () => {
    const parsed = processContentInputSchema.safeParse({
      rawInput: "https://x.com/usuario/status/1234567890",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.platforms).toEqual(["LINKEDIN"]);
    }
  });

  it("aceita tom e idioma opcionais no processamento", () => {
    const parsed = processContentInputSchema.safeParse({
      rawInput: "https://example.com/artigo",
      tone: "direto",
      language: "en-US",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tone).toBe("direto");
      expect(parsed.data.language).toBe("en-US");
    }
  });

  it("rejeita salvamento com conteúdo vazio", () => {
    const parsed = saveContentInputSchema.safeParse({
      title: "Título",
      content: "   ",
      status: "DRAFT",
    });

    expect(parsed.success).toBe(false);
  });

  it("valida ações de refinamento do editor", () => {
    expect(
      refineContentInputSchema.safeParse({
        action: "adjust_tone",
        tone: "direto",
      }).success
    ).toBe(true);

    expect(
      refineContentInputSchema.safeParse({
        action: "acao_inexistente",
      }).success
    ).toBe(false);
  });
});
