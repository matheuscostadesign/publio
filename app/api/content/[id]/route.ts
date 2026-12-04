import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createRateLimiter } from "@/lib/rate-limit";
import { saveGeneratedContent } from "@/modules/ai-generation/editor-service";
import { saveContentInputSchema } from "@/modules/ai-generation/schemas";
import { getSessionState } from "@/modules/auth/session";

const saveRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Banco de dados não configurado." },
      { status: 503 }
    );
  }

  const { user } = await getSessionState();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const limit = saveRateLimiter.check(`save:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Muitas alterações em sequência. Aguarde alguns instantes." },
      { status: 429 }
    );
  }

  const { id } = await context.params;
  if (!id) {
    return NextResponse.json({ error: "ID inválido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Corpo da requisição inválido." },
      { status: 400 }
    );
  }

  const parsed = saveContentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos para salvamento.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const item = await saveGeneratedContent(user.id, id, parsed.data);
    if (!item) {
      return NextResponse.json(
        { error: "Conteúdo não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ item });
  } catch (error) {
    logger.error("Erro inesperado em PATCH /api/content/[id]", {
      userId: user.id,
      contentId: id,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });
    return NextResponse.json(
      { error: "Não foi possível salvar o conteúdo." },
      { status: 500 }
    );
  }
}
