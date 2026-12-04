import type {
  PlatformDefinition,
  TargetPlatformId,
} from "@/modules/platforms/types";

export const PLATFORM_REGISTRY: readonly PlatformDefinition[] = [
  {
    id: "LINKEDIN",
    name: "LinkedIn",
    formatLabel: "Publicação profissional",
    description:
      "Abertura atrativa, parágrafos curtos, desenvolvimento claro e CTA contextualizado.",
    mvpAvailable: true,
    plannedPhase: 2,
  },
  {
    id: "INSTAGRAM",
    name: "Instagram",
    formatLabel: "Legenda e carrossel",
    description:
      "Estrutura de slides com títulos curtos, legenda envolvente e CTA.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
  {
    id: "YOUTUBE",
    name: "YouTube",
    formatLabel: "Título, descrição e roteiro",
    description:
      "Estrutura de tópicos, gancho inicial e roteiro completo para vídeo.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
  {
    id: "TIKTOK",
    name: "TikTok",
    formatLabel: "Roteiro curto",
    description:
      "Gancho rápido, desenvolvimento enxuto, texto na tela e chamada final.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
  {
    id: "PINTEREST",
    name: "Pinterest",
    formatLabel: "Título e descrição SEO",
    description:
      "Texto otimizado para descoberta visual e palavras-chave relevantes.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
  {
    id: "BLOG",
    name: "Blog",
    formatLabel: "Artigo estruturado",
    description:
      "Título, subtítulos, introdução, desenvolvimento, conclusão e meta description.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
  {
    id: "GITHUB",
    name: "GitHub",
    formatLabel: "Markdown e documentação",
    description:
      "Estrutura técnica em Markdown para README, guias ou notas de release.",
    mvpAvailable: false,
    plannedPhase: 4,
  },
] as const;

export function getPlatformById(
  id: TargetPlatformId
): PlatformDefinition | undefined {
  return PLATFORM_REGISTRY.find((item) => item.id === id);
}
