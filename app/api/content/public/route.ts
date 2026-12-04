import { NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { createRateLimiter } from "@/lib/rate-limit";
import { processPublicContentPipeline } from "@/modules/ai-generation/pipeline-service";
import { processContentInputSchema } from "@/modules/ai-generation/schemas";
import {
  AINotConfiguredError,
  AIProviderError,
} from "@/modules/ai-generation/types";

const publicProcessRateLimiter = createRateLimiter({
  windowMs: 600_000,
  maxRequests: 5,
});

function resolveClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "anonymous";
}

export async function POST(request: Request) {
  const ip = resolveClientIp(request);
  const limit = publicProcessRateLimiter.check(`public:${ip}`);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error:
          "Limite temporário de uso atingido. Aguarde alguns minutos ou crie uma conta para continuar.",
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
    const result = await processPublicContentPipeline(parsed.data);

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
        source: result.source,
        analysis: result.analysis,
        generatedContent: result.generatedContent,
      },
      { status: 200 }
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

    logger.error("Erro inesperado em POST /api/content/public", {
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });

    return NextResponse.json(
      { error: "Não foi possível processar o conteúdo agora." },
      { status: 500 }
    );
  }
}
