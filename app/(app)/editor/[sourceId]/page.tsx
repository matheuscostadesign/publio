import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAIConfigured } from "@/lib/env";
import { getSourceEditorData } from "@/modules/ai-generation/editor-service";
import { requireUser } from "@/modules/auth/session";
import { ContentEditor } from "@/components/publio/content-editor";

type EditorDetailPageProps = {
  params: Promise<{ sourceId: string }>;
};

async function EditorDetailContent({
  params,
}: {
  params: EditorDetailPageProps["params"];
}) {
  const user = await requireUser();
  if (!user) {
    notFound();
  }

  const { sourceId } = await params;
  const data = await getSourceEditorData(user.id, sourceId);
  if (!data) {
    notFound();
  }

  return (
    <ContentEditor initialData={data} aiConfigured={isAIConfigured()} />
  );
}

export default function EditorDetailPage({ params }: EditorDetailPageProps) {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#f8fafc]">
            Editor de Conteúdo
          </h1>
          <p className="text-[16px] leading-6 text-[#94a3b8]">
            Edite, refine por plataforma, copie ou salve versões no histórico.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/history"
            className="inline-flex h-9 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
          >
            Histórico
          </Link>
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-3 text-[14px] font-medium text-[#020817] transition-colors duration-150 hover:bg-[#e2e8f0]"
          >
            Nova ideia
          </Link>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="h-96 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
        }
      >
        <EditorDetailContent params={params} />
      </Suspense>
    </div>
  );
}
