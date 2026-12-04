import { Suspense } from "react";
import Link from "next/link";
import { isAIConfigured, isDatabaseConfigured } from "@/lib/env";
import { requireUser } from "@/modules/auth/session";
import { getDashboardSummary } from "@/modules/history/history-service";
import { ContentComposer } from "@/components/publio/content-composer";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function ComposerSection() {
  return (
    <ContentComposer
      dbConfigured={isDatabaseConfigured()}
      aiConfigured={isAIConfigured()}
    />
  );
}

async function DashboardDataSection() {
  const user = await requireUser();

  const summary = user
    ? await getDashboardSummary(user.id)
    : {
        sourcesCount: 0,
        generatedCount: 0,
        draftsCount: 0,
        recentSources: [],
      };

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="indicadores-titulo" className="flex flex-col gap-4">
        <h2
          id="indicadores-titulo"
          className="text-[14px] font-medium uppercase tracking-wider text-[#94a3b8]"
        >
          Indicadores de utilização
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Fontes processadas</CardDescription>
              <CardTitle className="text-[28px] leading-9">
                {summary.sourcesCount}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Conteúdos gerados</CardDescription>
              <CardTitle className="text-[28px] leading-9">
                {summary.generatedCount}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <CardDescription>Rascunhos salvos</CardDescription>
              <CardTitle className="text-[28px] leading-9">
                {summary.draftsCount}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </section>

      <section aria-labelledby="historico-recente-titulo" className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="historico-recente-titulo"
            className="text-[20px] font-semibold leading-7 text-[#f8fafc]"
          >
            Histórico recente
          </h2>
          <Link
            href="/history"
            className="text-[14px] font-medium text-[#f8fafc] underline underline-offset-4 hover:text-[#cbd5e1]"
          >
            Ver histórico completo
          </Link>
        </div>

        {summary.recentSources.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-[14px] leading-5 text-[#94a3b8]">
                Nenhum conteúdo processado ainda. Os materiais gerados a partir do compositor acima aparecerão aqui com suas versões por plataforma.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {summary.recentSources.map((source) => (
              <Card key={source.id}>
                <CardContent className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14px] font-medium text-[#f8fafc]">
                      {source.previewText}
                    </p>
                    <p className="mt-1 text-[12px] text-[#94a3b8]">
                      Origem: {source.sourceType} ·{" "}
                      {new Intl.DateTimeFormat("pt-BR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      }).format(source.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {source.platforms.map((platform) => (
                      <Badge key={platform} variant="highlight">
                        {platform}
                      </Badge>
                    ))}
                    <Link
                      href={`/editor/${source.id}`}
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
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-brand-gradient">
          Dashboard
        </h1>
        <p className="max-w-2xl text-[16px] leading-6 text-[#94a3b8]">
          Crie novos conteúdos, acompanhe seus indicadores de uso e retome rascunhos recentes.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-80 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
        }
      >
        <ComposerSection />
      </Suspense>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-24 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
            <div className="h-24 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
            <div className="h-24 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
          </div>
        }
      >
        <DashboardDataSection />
      </Suspense>
    </div>
  );
}
