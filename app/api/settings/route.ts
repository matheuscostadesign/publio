import { NextResponse } from "next/server";
import { createRateLimiter } from "@/lib/rate-limit";
import { isDatabaseConfigured } from "@/lib/env";
import { logger } from "@/lib/logger";
import { getSessionState } from "@/modules/auth/session";
import { updateUserSettingsSchema } from "@/modules/users/schemas";
import {
  getUserSettings,
  updateUserSettings,
} from "@/modules/users/settings-service";

const settingsRateLimiter = createRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
});

export async function GET() {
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

  try {
    const settings = await getUserSettings(user.id);
    if (!settings) {
      return NextResponse.json(
        { error: "Usuário não encontrado." },
        { status: 404 }
      );
    }
    return NextResponse.json({ settings });
  } catch (error) {
    logger.error("Falha ao consultar configurações do usuário", {
      userId: user.id,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });
    return NextResponse.json(
      { error: "Erro ao carregar configurações." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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

  const limit = settingsRateLimiter.check(`settings:${user.id}`);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Muitas alterações em sequência. Aguarde alguns segundos." },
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

  const parsed = updateUserSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Dados inválidos.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const settings = await updateUserSettings(user.id, parsed.data);
    return NextResponse.json({ settings });
  } catch (error) {
    logger.error("Falha ao salvar configurações do usuário", {
      userId: user.id,
      error: error instanceof Error ? error.message : "Erro desconhecido",
    });
    return NextResponse.json(
      { error: "Não foi possível salvar suas configurações." },
      { status: 500 }
    );
  }
}
