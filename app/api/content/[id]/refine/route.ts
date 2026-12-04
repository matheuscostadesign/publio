import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createRateLimiter } from "@/lib/rate-limit";
import { refineGeneratedContent } from "@/modules/ai-generation/editor-service";
import { refineContentInputSchema } from "@/modules/ai-generation/schemas";
import {
  AINotConfiguredError,
  AIProviderError,
} from "@/modules/ai-generation/types";
import { getSessionState } from "@/modules/auth/session";

const refineRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 15,
});

export async function POST(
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

  const limit = refineRateLimiter.check(`refine:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Limite de refinamentos por minuto atingido. Aguarde." },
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

  const parsed = refineContentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Solicitação de refinamento inválida.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const item = await refineGeneratedContent(user.id, id, parsed.data);
    if (!item) {
      return NextResponse.json(
        { error: "Conteúdo não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof AIProviderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    logger.error("Erro inesperado em POST /api/content/[id]/refine", {
      userId: user.id,
      contentId: id,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });

    return NextResponse.json(
      { error: "Não foi possível refinar este conteúdo agora." },
      { status: 500 }
    );
  }
}
