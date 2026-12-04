# ROADMAP — Publio

## Visão Geral
O desenvolvimento do Publio segue entregas incrementais para garantir base sólida, segurança e funcionamento real em cada etapa.

---

## Fase 0 — Auditoria (Concluída)
- Inspeção completa do projeto Next.js `16.5.0` e React `19.3.1` existente.
- Verificação de Tailwind CSS v4 (`@tailwindcss/turbopack`), TypeScript `strict`, ESLint e `cacheComponents: true`.
- Definição da arquitetura modular e plano incremental de adaptação.

## Fase 1 — Fundação (Concluída)
- Identidade visual oficial (Instrument Sans, paleta escura minimalista, WCAG 2.2 AA).
- Shell de navegação e páginas base: Dashboard, Editor, Histórico, Integrações e Configurações.
- Modelagem completa do PostgreSQL via Prisma ORM v7 (`User`, `Session`, `Account`, `Verification`, `SocialAccount`, `ContentSource`, `ContentJob`, `GeneratedContent`, `Publication`, `PublicationLog`, `UserSettings`, `AIConfiguration`).
- Autenticação real com Better Auth (e-mail/senha) e `proxy.ts`.
- Utilitários de segurança: validação anti-SSRF, criptografia AES-256-GCM, rate limiting e logging estruturado.

## Fase 2 — Fluxo Principal do MVP (`X / Texto → LinkedIn`) (Concluída)
- Ingestão de conteúdo: detecção automática de URL do X, URL de artigo ou texto colado manualmente.
- Extração de publicação do X via endpoint oficial documentado (`publish.twitter.com/oembed`) e extração segura de artigos com proteção anti-SSRF em redirects e fallback imediato para entrada manual.
- Camada de análise com IA (`content-analysis`) isolando o conteúdo externo contra prompt injection.
- Camada agnóstica de geração (`ai-generation` + `platforms/linkedin`) com interface `AIProvider` e adapter OpenAI validado por Zod.
- Editor funcional (`/editor/[sourceId]`): edição livre, regeneração, ajuste de tom, encurtar/expandir, alteração de estilo, nova abordagem, cópia e salvamento de versões.

## Fase 3 — Histórico Completo (Próxima)
- Consolidação de busca, filtros combinados, ordenação e gestão de versões/status no histórico.

## Fase 4 — Expansão de Plataformas
- Regras e prompts dedicados para: Instagram, YouTube, TikTok, Pinterest, Blog e GitHub (Markdown).

## Fase 5 — Integrações Sociais e Publicação Real
- Fluxos OAuth 2.0 oficiais por plataforma (X, LinkedIn, Instagram, YouTube, TikTok, Pinterest).
- Armazenamento criptografado de tokens em `SocialAccount`.
- Adaptadores de publicação reais com registro em `Publication` e `PublicationLog`.

## Fase 6 — Recursos Avançados e Escala
- Fila assíncrona com Redis e BullMQ + worker dedicado.
- Agendamento de publicações.
- Planos, limites de uso, cobrança (`billing`) e métricas avançadas.
