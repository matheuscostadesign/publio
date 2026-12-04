import { Suspense } from "react";
import Link from "next/link";
import type { ContentStatus, Platform } from "@/generated/prisma/client";
import { requireUser } from "@/modules/auth/session";
import { listUserHistory } from "@/modules/history/history-service";
import { PLATFORM_REGISTRY } from "@/modules/platforms/registry";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type HistoryPageProps = {
  searchParams: Promise<{
    q?: string;
    platform?: string;
    status?: string;
  }>;
};

const VALID_STATUSES: ContentStatus[] = [
  "DRAFT",
  "READY",
  "PUBLISHED",
  "ARCHIVED",
];

function parsePlatformParam(value?: string): Platform | "ALL" {
  if (!value || value === "ALL") {
    return "ALL";
  }
  const match = PLATFORM_REGISTRY.find((item) => item.id === value);
  return match ? (match.id as Platform) : "ALL";
}

function parseStatusParam(value?: string): ContentStatus | "ALL" {
  if (!value || value === "ALL") {
    return "ALL";
  }
  return VALID_STATUSES.includes(value as ContentStatus)
    ? (value as ContentStatus)
    : "ALL";
}

async function HistoryContent({
  searchParams,
}: {
  searchParams: HistoryPageProps["searchParams"];
}) {
  const user = await requireUser();
  const params = await searchParams;

  const query = params.q?.trim() ?? "";
  const platform = parsePlatformParam(params.platform);
  const status = parseStatusParam(params.status);

  const items = user
    ? await listUserHistory(user.id, { query, platform, status })
    : [];

  return (
    <div className="flex flex-col gap-6">
      <form
        method="GET"
        action="/history"
        className="grid grid-cols-1 gap-3 rounded-[12px] border border-[#121b2c] bg-[#091122] p-4 sm:grid-cols-12"
      >
        <div className="sm:col-span-5">
          <label htmlFor="history-search" className="sr-only">
            Buscar no histórico
          </label>
          <Input
            id="history-search"
            name="q"
            defaultValue={query}
            placeholder="Buscar por texto, título ou URL..."
          />
        </div>

        <div className="sm:col-span-3">
          <label htmlFor="history-platform" className="sr-only">
            Filtrar por plataforma
          </label>
          <Select id="history-platform" name="platform" defaultValue={platform}>
            <option value="ALL">Todas as plataformas</option>
            {PLATFORM_REGISTRY.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="history-status" className="sr-only">
            Filtrar por status
          </label>
          <Select id="history-status" name="status" defaultValue={status}>
            <option value="ALL">Todos os status</option>
            <option value="DRAFT">Rascunho</option>
            <option value="READY">Pronto</option>
            <option value="PUBLISHED">Publicado</option>
            <option value="ARCHIVED">Arquivado</option>
          </Select>
        </div>

        <div className="sm:col-span-2 flex gap-2">
          <Button type="submit" variant="primary" className="w-full">
            Filtrar
          </Button>
        </div>
      </form>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[14px] leading-5 text-[#94a3b8]">
              {query || platform !== "ALL" || status !== "ALL"
                ? "Nenhum conteúdo encontrado para os filtros informados."
                : "Seu histórico está vazio. Conteúdos gerados e salvos aparecerão aqui."}
            </p>
            <Link
              href="/dashboard"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
            >
              Voltar ao Dashboard
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="highlight">{item.platform}</Badge>
                    <Badge variant="default">{item.status}</Badge>
                    <Badge variant="muted">v{item.version}</Badge>
                  </div>
                  <span className="text-[12px] text-[#94a3b8]">
                    {new Intl.DateTimeFormat("pt-BR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    }).format(item.updatedAt)}
                  </span>
                </div>

                {item.title ? (
                  <h2 className="text-[16px] font-semibold text-[#f8fafc]">
                    {item.title}
                  </h2>
                ) : null}

                <p className="text-[14px] leading-5 text-[#94a3b8]">
                  {item.preview}
                </p>

                <div className="flex justify-end pt-1">
                  <Link
                    href={`/editor/${item.sourceId}`}
                    className="inline-flex h-8 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 text-[13px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
                  >
                    Abrir no Editor
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export default function HistoryPage({ searchParams }: HistoryPageProps) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#f8fafc]">
          Histórico
        </h1>
        <p className="text-[16px] leading-6 text-[#94a3b8]">
          Consulte origens processadas, versões geradas, plataformas de destino e status de publicação.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-40 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
        }
      >
        <HistoryContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
