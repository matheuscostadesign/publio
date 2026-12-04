import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createRateLimiter } from "@/lib/rate-limit";
import { processContentPipeline } from "@/modules/ai-generation/pipeline-service";
import { processContentInputSchema } from "@/modules/ai-generation/schemas";
import {
  AINotConfiguredError,
  AIProviderError,
} from "@/modules/ai-generation/types";
import { getSessionState } from "@/modules/auth/session";

const processRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 10,
});

export async function POST(request: Request) {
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

  const limit = processRateLimiter.check(`process:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Limite de processamentos por minuto atingido. Aguarde alguns instantes.",
      },
      { status: 429 }
    );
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

  const parsed = processContentInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos para processamento.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await processContentPipeline(user.id, parsed.data);

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.outcome.error,
          fallbackToManual: result.outcome.fallbackToManual,
          detectedType: result.outcome.detectedType,
          sourceUrl: result.outcome.sourceUrl,
        },
        { status: 422 }
      );
    }

    return NextResponse.json(
      {
        sourceId: result.sourceId,
        jobId: result.jobId,
        analysis: result.analysis,
        generatedContents: result.generatedContents,
      },
      { status: 201 }
    );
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

    logger.error("Erro inesperado em POST /api/content/process", {
      userId: user.id,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });

    return NextResponse.json(
      { error: "Não foi possível processar o conteúdo agora." },
      { status: 500 }
    );
  }
}
