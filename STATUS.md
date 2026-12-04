# STATUS — Publio

**Fase atual:** Fase 2 — Fluxo principal do MVP (`X / Texto → LinkedIn`) concluída  
**Última atualização:** 2026-12-04

## O que está implementado
- **Fase 0 e Fase 1:** Arquitetura modular, identidade visual Instrument Sans, Prisma ORM v7, Better Auth, `proxy.ts`, páginas base, configurações persistentes e utilitários de segurança.
- **Fase 2 — Fluxo principal (`X / Texto → LinkedIn`):**
  - `modules/content-ingestion/`: detecção automática de entrada, extrator X via `publish.twitter.com/oembed`, extrator de artigos HTML públicos com validação anti-SSRF em redirecionamentos e fallback imediato para entrada manual.
  - `modules/content-analysis/`: prompt estruturado com delimitadores `<UNTRUSTED_SOURCE_CONTENT>` contra prompt injection e validação Zod do resultado.
  - `modules/platforms/linkedin.ts`: regras editoriais e prompt dedicado para LinkedIn.
  - `modules/ai-generation/`: interface agnóstica `AIProvider`, implementação `OpenAIProvider`, pipeline completo (`processContentPipeline`) e serviço de editor/refinamento (`editor-service.ts`).
  - Route Handlers protegidos (`POST /api/content/process`, `PATCH /api/content/[id]`, `POST /api/content/[id]/refine`) com autenticação, autorização por `userId`, Zod e rate limiting, além do endpoint público com rate limit por IP (`POST /api/content/public`).
  - UI completa: tela inicial pública minimalista (`/`) com entrada única e fluxo em 3 steps (Origem → Configuração → Resultado), área autenticada em `/dashboard`, `/editor/[sourceId]`, `/history`, `/integrations` e `/settings`.

## Em andamento
- Validação final da Fase 2 (Vitest, TypeScript, ESLint e build de produção).

## Pendente
- **Fase 3:** Refinamentos de busca, filtros e gestão de histórico.
- **Fase 4:** Expansão para Instagram, YouTube, TikTok, Pinterest, Blog e GitHub.
- **Fase 5:** OAuth oficial e publicação real nas redes sociais.
- **Fase 6:** Agendamento, Redis/BullMQ e billing.

## Problemas conhecidos / Pré-requisitos de ambiente
- Para executar autenticação e persistência localmente, é necessário configurar `DATABASE_URL` no `.env` e rodar `npm run db:push`.
- Para executar análise e geração reais com IA, é necessário configurar `OPENAI_API_KEY` no `.env`. Sem a chave, o sistema informa explicitamente a ausência de configuração (HTTP `503`) sem simular respostas.

## Próxima tarefa recomendada
Validar o fluxo completo em ambiente com PostgreSQL + `OPENAI_API_KEY` configurados e avançar para a **Fase 3** ou **Fase 4** (expansão de plataformas).
