import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/modules/auth/session";
import { getDashboardSummary } from "@/modules/history/history-service";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function EditorListContent() {
  const user = await requireUser();
  const summary = user
    ? await getDashboardSummary(user.id)
    : { recentSources: [] };

  if (summary.recentSources.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Nenhum conteúdo selecionado</CardTitle>
          <CardDescription>
            Gere um conteúdo a partir do Dashboard ou abra um registro salvo pelo Histórico para começar a editar por plataforma.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-4 text-[14px] font-medium text-[#020817] transition-colors duration-150 hover:bg-[#e2e8f0]"
          >
            Ir para o Dashboard
          </Link>
          <Link
            href="/history"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-4 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
          >
            Abrir Histórico
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {summary.recentSources.map((source) => (
        <Card key={source.id}>
          <CardContent className="p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium text-[#f8fafc]">
                {source.previewText}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-[#94a3b8]">
                  {source.sourceType} ·{" "}
                  {new Intl.DateTimeFormat("pt-BR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(source.createdAt)}
                </span>
                {source.platforms.map((platform) => (
                  <Badge key={platform} variant="highlight">
                    {platform}
                  </Badge>
                ))}
              </div>
            </div>
            <Link
              href={`/editor/${source.id}`}
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-4 text-[14px] font-medium text-[#020817] transition-colors duration-150 hover:bg-[#e2e8f0]"
            >
              Abrir no Editor
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function EditorIndexPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#f8fafc]">
          Editor de Conteúdo
        </h1>
        <p className="text-[16px] leading-6 text-[#94a3b8]">
          Selecione um conteúdo recente para editar, refinar tom, copiar ou salvar versões.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-44 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
        }
      >
        <EditorListContent />
      </Suspense>
    </div>
  );
}
