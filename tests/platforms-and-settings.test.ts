import { describe, expect, it } from "vitest";
import { PLATFORM_REGISTRY } from "@/modules/platforms/registry";
import { updateUserSettingsSchema } from "@/modules/users/schemas";

describe("platforms and user settings", () => {
  it("lista as 7 plataformas com apenas LinkedIn liberada no MVP", () => {
    expect(PLATFORM_REGISTRY).toHaveLength(7);
    const mvpPlatforms = PLATFORM_REGISTRY.filter((p) => p.mvpAvailable);
    expect(mvpPlatforms.map((p) => p.id)).toEqual(["LINKEDIN"]);
  });

  it("valida dados válidos de preferências do usuário", () => {
    const parsed = updateUserSettingsSchema.safeParse({
      name: "Maria Silva",
      defaultLanguage: "pt-BR",
      defaultTone: "profissional",
    });

    expect(parsed.success).toBe(true);
  });

  it("rejeita nome curto ou idioma/tom não suportado", () => {
    const parsed = updateUserSettingsSchema.safeParse({
      name: "A",
      defaultLanguage: "fr-FR",
      defaultTone: "invalido",
    });

    expect(parsed.success).toBe(false);
  });
});
