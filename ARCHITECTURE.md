# ARCHITECTURE — Publio

## Visão Geral
O Publio é uma aplicação full-stack baseada em **Next.js 16.5 (App Router)** com separação explícita entre interface (`app/`, `components/`), regras de negócio (`modules/`), infraestrutura (`lib/`) e persistência (`prisma/`).

## Stack Atual
- **Framework:** Next.js 16.5.0 (App Router, `cacheComponents: true`, `partialPrefetching: true`)
- **UI:** React 19.3.1, Tailwind CSS v4 (`@tailwindcss/turbopack`), Phosphor Icons, Instrument Sans
- **Banco de dados:** PostgreSQL com Prisma ORM v7 (`@prisma/adapter-pg`)
- **Autenticação:** Better Auth (e-mail/senha, sessões persistidas no PostgreSQL, cookies HTTP-only)
- **IA:** SDK oficial `openai` encapsulado pela interface `AIProvider`
- **Validação:** Zod
- **Testes:** Vitest

## Organização de Módulos (`modules/`)

- `modules/auth/`: Instância Better Auth (`getAuth`), cliente React (`authClient`) e helpers de sessão no servidor (`getSessionState`, `requireUser`).
- `modules/users/`: Schemas Zod e serviço de perfil/preferências do usuário (`UserSettings`), sempre isolados por `userId`.
- `modules/content-ingestion/`: Detecção de tipo de entrada, sanitização de HTML, extrator de posts do X (`publish.twitter.com/oembed`), extrator de artigos com verificação de redirects anti-SSRF e fallback para entrada manual.
- `modules/content-analysis/`: Análise estruturada da origem com proteção contra prompt injection via delimitadores `<UNTRUSTED_SOURCE_CONTENT>` e validação por `contentAnalysisSchema`.
- `modules/ai-generation/`: Interface `AIProvider`, adapter `OpenAIProvider`, prompts de refinamento, `pipeline-service.ts` e `editor-service.ts` com versionamento em `GeneratedContent`.
- `modules/platforms/`: Catálogo tipado (`registry.ts`) e regras específicas por canal (`linkedin.ts` ativo no MVP).
- `modules/social-integrations/`: Catálogo honesto das conexões sociais planejadas e consulta de `SocialAccount` por usuário.
- `modules/history/`: Consultas reais de resumo do Dashboard e listagem filtrada de `ContentSource` + `GeneratedContent`.

## Fluxo Principal do MVP
- **Entrada Pública em Steps (`/` → `POST /api/content/public` ou `/api/content/process`):**
  1. Step 1 apresenta campo único para URL do X, URL de artigo ou texto colado manualmente.
  2. Step 2 exibe a origem detectada (com fallback manual se necessário), seleção de plataforma, tom e idioma.
  3. Step 3 exibe o resultado gerado pronto para cópia/edição; usuários autenticados salvam automaticamente no histórico e podem abrir `/editor/[sourceId]`.
- **Área Interna Autenticada (`/dashboard`, `/editor`, `/history`, `/integrations`, `/settings`):** protegida por `proxy.ts` + validação de sessão no servidor (`requireUser()`).
- **Pipeline de Processamento (`POST /api/content/process`):**
  1. Valida sessão (`userId`), rate limit e payload com `processContentInputSchema`.
  2. Garante provedor de IA configurado (`getAIProvider()`).
  3. Executa `ingestContent`: se a URL falhar ou exigir autenticação, retorna `422` com `fallbackToManual: true` para liberar entrada manual preservando a URL de origem.
  4. Persiste `ContentSource` e `ContentJob` (`PROCESSING`).
  5. Executa `analyzeSourceContent` e salva `analysisJson`.
  6. Gera conteúdo para cada plataforma solicitada (`LINKEDIN`) e grava `GeneratedContent` (`v1`, `DRAFT`).
  7. Atualiza `ContentJob` para `COMPLETED` (ou `FAILED` em erro) e direciona o usuário para `/editor/[sourceId]`.

## Camada de Segurança (`lib/`)
- `lib/env.ts`: Leitura e validação de variáveis de ambiente no servidor (`server-only`).
- `lib/db.ts`: Singleton `PrismaClient` com `@prisma/adapter-pg`.
- `lib/crypto.ts`: Criptografia autenticada AES-256-GCM para proteção de tokens OAuth futuros.
- `lib/url-safety.ts`: Proteção anti-SSRF (bloqueio de IPs privados, loopback, link-local, credenciais na URL e protocolos inválidos).
- `lib/rate-limit.ts`: Rate limiter sliding-window por chave (`userId`).
- `lib/logger.ts`: Logs estruturados em JSON com redação automática de segredos.
