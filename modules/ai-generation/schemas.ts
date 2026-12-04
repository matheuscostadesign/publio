import { z } from "zod";

export const generatedPlatformContentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(20).max(5_000),
});

export type GeneratedPlatformContent = z.infer<
  typeof generatedPlatformContentSchema
>;

export const processContentInputSchema = z.object({
  rawInput: z
    .string()
    .trim()
    .min(1, "Insira uma URL ou texto para processar.")
    .max(16_000, "O conteúdo informado excede o limite permitido."),
  manualText: z
    .string()
    .trim()
    .max(16_000, "O texto manual excede o limite permitido.")
    .optional(),
  platforms: z
    .array(z.enum(["LINKEDIN"]))
    .min(1, "Selecione pelo menos uma plataforma disponível.")
    .default(["LINKEDIN"]),
  language: z.enum(["pt-BR", "en-US", "es-ES"]).optional(),
  tone: z
    .enum([
      "profissional",
      "conversacional",
      "tecnico",
      "educativo",
      "direto",
    ])
    .optional(),
});

export type ProcessContentInput = z.infer<typeof processContentInputSchema>;

export const saveContentInputSchema = z.object({
  title: z
    .string()
    .trim()
    .max(200, "O título deve ter no máximo 200 caracteres.")
    .optional(),
  content: z
    .string()
    .trim()
    .min(1, "O conteúdo não pode ficar vazio.")
    .max(10_000, "O conteúdo excede o limite máximo permitido."),
  status: z.enum(["DRAFT", "READY"]).optional(),
});

export type SaveContentInput = z.infer<typeof saveContentInputSchema>;

export const REFINE_ACTIONS = [
  "regenerate",
  "adjust_tone",
  "shorten",
  "expand",
  "change_style",
  "new_approach",
] as const;

export const REFINE_STYLES = [
  "storytelling",
  "lista_pratica",
  "analise_direta",
  "provocacao_construtiva",
] as const;

export const refineContentInputSchema = z.object({
  action: z.enum(REFINE_ACTIONS),
  tone: z
    .enum([
      "profissional",
      "conversacional",
      "tecnico",
      "educativo",
      "direto",
    ])
    .optional(),
  style: z.enum(REFINE_STYLES).optional(),
});

export type RefineContentInput = z.infer<typeof refineContentInputSchema>;
