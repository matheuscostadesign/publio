import { z } from "zod";

export const SUPPORTED_LANGUAGES = [
  { value: "pt-BR", label: "Português (Brasil)" },
  { value: "en-US", label: "Inglês (EUA)" },
  { value: "es-ES", label: "Espanhol" },
] as const;

export const SUPPORTED_TONES = [
  { value: "profissional", label: "Profissional" },
  { value: "conversacional", label: "Conversacional" },
  { value: "tecnico", label: "Técnico" },
  { value: "educativo", label: "Educativo" },
  { value: "direto", label: "Direto" },
] as const;

export const updateUserSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "O nome deve ter pelo menos 2 caracteres.")
    .max(80, "O nome deve ter no máximo 80 caracteres."),
  defaultLanguage: z.enum(["pt-BR", "en-US", "es-ES"]),
  defaultTone: z.enum([
    "profissional",
    "conversacional",
    "tecnico",
    "educativo",
    "direto",
  ]),
});

export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
