import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/lib/env";
import { getAuth } from "@/modules/auth/auth";

export async function GET(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Banco de dados não configurado. Defina DATABASE_URL no arquivo .env.",
      },
      { status: 503 }
    );
  }
  const handler = toNextJsHandler(getAuth());
  return handler.GET(request);
}

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Banco de dados não configurado. Defina DATABASE_URL no arquivo .env.",
      },
      { status: 503 }
    );
  }
  const handler = toNextJsHandler(getAuth());
  return handler.POST(request);
}
