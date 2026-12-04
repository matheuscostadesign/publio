# INTEGRATIONS — Publio

Este documento registra exclusivamente o estado real de cada integração externa do Publio, sem simular conexões ou APIs.

## Provedor de Inteligência Artificial

| Integração | Finalidade | Status | Fase | Observações |
| :--- | :--- | :--- | :--- | :--- |
| **OpenAI API** | Análise estruturada de conteúdo, geração para LinkedIn e refinamentos no editor | Implementada | Fase 2 | Encapsulada atrás de `AIProvider` (`modules/ai-generation/providers/openai-provider.ts`). Requer `OPENAI_API_KEY` válida e retorna HTTP `503` claro quando ausente. |

## Extração de Conteúdo (Ingestão)

| Fonte | Estratégia técnica | Status | Fase | Limitações conhecidas |
| :--- | :--- | :--- | :--- | :--- |
| **X (Twitter)** | Endpoint documentado `publish.twitter.com/oembed` | Implementada | Fase 2 | Posts privados, removidos ou bloqueados não são acessíveis; aciona fallback imediato para texto colado manualmente preservando a URL. |
| **Artigos Web** | Fetch HTTP(S) com validação anti-SSRF em redirects (`redirect: "manual"`, máx. 3 hops) e extração de HTML | Implementada | Fase 2 | Sites com paywall, proteção anti-bot ou renderização exclusivamente client-side acionam fallback imediato para texto manual. |
| **Texto Manual** | Entrada direta no compositor ou via fallback | Implementada | Fase 2 | Validação de tamanho entre 20 e 15.000 caracteres e sanitização antes do envio à IA. |

## Redes Sociais (OAuth e Publicação)

Nenhuma rede social possui OAuth ou publicação ativa até a Fase 2. Todas as contas exibem status real (`Não conectada` / `Fase 5`) na interface.

| Plataforma | Método previsto | Escopos / Permissões previstos | Status | Fase prevista | Limitações conhecidas |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **X** | OAuth 2.0 PKCE | `tweet.read`, `tweet.write`, `users.read`, `offline.access` | Não implementada | Fase 5 | Requer aplicativo aprovado no X Developer Portal e limites de plano da API. |
| **LinkedIn** | OAuth 2.0 | `openid`, `profile`, `w_member_social` | Não implementada | Fase 5 | Publicação oficial depende do produto *Share on LinkedIn* aprovado no LinkedIn Developer Portal. |
| **Instagram** | Meta Graph API (OAuth 2.0) | `instagram_basic`, `instagram_content_publish`, `pages_show_list` | Não implementada | Fase 5 | Exige conta Instagram Profissional vinculada a Página Meta e revisão de app. |
| **YouTube** | Google OAuth 2.0 | `youtube.upload`, `youtube.readonly` | Não implementada | Fase 5 | Publicação real aplicável apenas quando houver mídia de vídeo; metadados via YouTube Data API v3. |
| **TikTok** | TikTok Login Kit / Content Posting API | `user.info.basic`, `video.publish` | Não implementada | Fase 5 | Requer aprovação de aplicativo e auditoria da Content Posting API. |
| **Pinterest** | Pinterest OAuth 2.0 (API v5) | `boards:read`, `pins:read`, `pins:write` | Não implementada | Fase 5 | Criação de Pins exige mídia e quadro selecionado. |
