<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

---

# Publio — Guia de Desenvolvimento

**Produto:** Publio — *One idea. Every platform.*
**Objetivo:** Plataforma SaaS de reaproveitamento inteligente de conteúdo com IA, transformando uma única ideia (link do X, artigo ou texto) em conteúdos adaptados para múltiplos canais.

## Arquitetura e Estrutura

O projeto utiliza **Next.js 16.5 (App Router)** diretamente na raiz (`c:\Dev-front\publio`, sem subpasta `src/`), com alias `@/*` apontando para `./*`.

- `app/`: Rotas App Router (`(auth)` para login/cadastro, `(app)` para Dashboard, Editor, Histórico, Integrações e Configurações) e Route Handlers (`api/`).
- `components/ui/`: Primitivos visuais minimalistas (Tailwind CSS v4).
- `components/layout/`: Shell de navegação, menu de usuário e avisos de configuração.
- `components/publio/`: Componentes de domínio (compositor de conteúdo, formulários de autenticação e configurações).
- `modules/`: Regras de negócio separadas por responsabilidade (`auth`, `users`, `platforms`, `social-integrations`, `history` e módulos futuros das Fases 2–6).
- `lib/`: Utilitários transversais (`db.ts`, `env.ts`, `crypto.ts`, `url-safety.ts`, `rate-limit.ts`, `logger.ts`, `cn.ts`).
- `prisma/`: Schema do PostgreSQL (`schema.prisma`) e migrações.
- `generated/prisma/`: Cliente Prisma gerado (`prisma-client`).
- `tests/`: Testes automatizados com Vitest.

## Regras Obrigatórias

1. **Zero comentários de código** em arquivos de código-fonte (`.ts`, `.tsx`, `.css`, `.mjs`, `.prisma`).
2. **Next.js 16.5 (`cacheComponents: true` + `partialPrefetching: true`)**:
   - Não utilizar `export const dynamic = ...` em páginas ou Route Handlers.
   - Qualquer leitura de `headers()`, `cookies()` ou consulta dinâmica por usuário deve ocorrer dentro de um boundary `<Suspense>`.
   - Interceptação de rotas usa `proxy.ts` na raiz (exportando `proxy`), não `middleware.ts`.
3. **Prisma ORM v7**:
   - Configuração da CLI em `prisma.config.ts`.
   - Driver PostgreSQL via `@prisma/adapter-pg` + `pg` em `lib/db.ts`.
   - Cliente importado de `@/generated/prisma/client`.
4. **Segurança e Honestidade Funcional**:
   - Nunca simular conexões OAuth, publicações reais ou respostas de IA.
   - Sempre validar entradas com Zod, filtrar consultas por `userId` e validar URLs contra SSRF via `lib/url-safety.ts`.
   - Criptografar segredos de integrações sociais com `lib/crypto.ts` (AES-256-GCM).
   - Nunca expor chaves de servidor em componentes Client (`"use client"`).
5. **Identidade Visual & Acessibilidade (WCAG 2.2 AA)**:
   - Fonte `Instrument Sans`, superfícies `#000000` e `#020817`, bordas `#1e293b`, texto `#94a3b8` e `#f8fafc`.
   - Estados de foco visíveis e semântica HTML adequada.

## Comandos Úteis

- `npm run dev`: Inicia o servidor de desenvolvimento.
- `npm run lint`: Executa ESLint.
- `npx tsc --noEmit`: Verifica tipagem TypeScript estrita.
- `npm test`: Executa os testes automatizados com Vitest.
- `npm run db:generate`: Gera o cliente Prisma em `generated/prisma`.
- `npm run db:push`: Sincroniza o schema com o banco PostgreSQL configurado em `.env`.
- `npm run build`: Executa build de produção (usar apenas quando houver impacto estrutural, dependências ou fechamento de fase).
