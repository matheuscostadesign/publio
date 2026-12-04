import { Suspense } from "react";
import Link from "next/link";
import { isAIConfigured } from "@/lib/env";
import { getSessionState } from "@/modules/auth/session";
import { PublicStepperFlow } from "@/components/publio/public-stepper-flow";

async function PublicHeaderNav() {
  const { user } = await getSessionState();

  if (user) {
    return (
      <nav aria-label="Navegação da conta" className="flex items-center gap-4 text-[14px]">
        <Link
          href="/dashboard"
          className="text-[#94a3b8] hover:text-[#f8fafc] transition-colors duration-150"
        >
          Dashboard
        </Link>
        <Link
          href="/history"
          className="text-[#94a3b8] hover:text-[#f8fafc] transition-colors duration-150"
        >
          Histórico
        </Link>
        <Link
          href="/settings"
          className="rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 py-1.5 font-medium text-[#f8fafc] hover:border-[#2d3b55] hover:bg-[#192438] transition-colors duration-150"
        >
          Configurações
        </Link>
      </nav>
    );
  }

  return (
    <nav aria-label="Acesso à plataforma" className="flex items-center gap-4 text-[14px]">
      <Link
        href="/login"
        className="text-[#94a3b8] hover:text-[#f8fafc] transition-colors duration-150"
      >
        Entrar
      </Link>
      <Link
        href="/register"
        className="rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 py-1.5 font-medium text-[#f8fafc] hover:border-[#2d3b55] hover:bg-[#192438] transition-colors duration-150"
      >
        Criar conta
      </Link>
    </nav>
  );
}

async function PublicFlowContainer() {
  const { dbConfigured, user } = await getSessionState();

  return (
    <PublicStepperFlow
      isAuthenticated={Boolean(user)}
      dbConfigured={dbConfigured}
      aiConfigured={isAIConfigured()}
    />
  );
}

export default function PublicHomePage() {
  return (
    <div className="min-h-screen bg-[#020817] text-[#94a3b8] flex flex-col">
      <header className="border-b border-[#121b2c] bg-[#020817] px-6 h-16 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-[6px] bg-[#f8fafc] text-[14px] font-bold text-[#020817]">
            P
          </span>
          <span className="text-[16px] font-semibold tracking-tight text-[#f8fafc]">
            Publio
          </span>
        </Link>

        <Suspense
          fallback={<div className="h-8 w-36" aria-hidden="true" />}
        >
          <PublicHeaderNav />
        </Suspense>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <Suspense
          fallback={
            <div className="w-full max-w-2xl h-36 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
          }
        >
          <PublicFlowContainer />
        </Suspense>
      </main>

      <footer className="border-t border-[#121b2c] bg-[#020817] py-6 px-6 flex flex-col items-center gap-2 text-center">
        <div className="inline-flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#f8fafc] text-[12px] font-bold text-[#020817]">
            P
          </span>
          <span className="text-[14px] font-semibold text-[#f8fafc]">
            Publio
          </span>
        </div>
        <p className="text-[12px] text-[#64748b]">
          © 2026 Publio. One idea. Every platform.
        </p>
      </footer>
    </div>
  );
}
