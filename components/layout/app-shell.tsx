import { Suspense } from "react";
import Link from "next/link";
import { NavLinks } from "@/components/layout/nav-links";
import { UserSlot } from "@/components/layout/user-slot";
import { SetupNotice } from "@/components/layout/setup-notice";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#020817] text-[#94a3b8] flex flex-col lg:flex-row">
      <a
        href="#conteudo-principal"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-[#f8fafc] focus:px-4 focus:py-2 focus:text-[14px] focus:font-medium focus:text-[#020817]"
      >
        Ir para o conteúdo principal
      </a>

      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[#121b2c] bg-[#020817] p-6">
        <div className="flex flex-col gap-8">
          <Link href="/" className="flex items-center gap-3 group">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#f8fafc] text-[15px] font-bold text-[#020817]">
              P
            </span>
            <span className="flex flex-col">
              <span className="text-[18px] font-semibold leading-5 tracking-tight text-[#f8fafc]">
                Publio
              </span>
              <span className="text-[12px] leading-4 text-[#64748b]">
                One idea. Every platform.
              </span>
            </span>
          </Link>

          <Suspense
            fallback={<div className="h-[210px]" aria-hidden="true" />}
          >
            <NavLinks orientation="vertical" />
          </Suspense>
        </div>

        <Suspense
          fallback={
            <div className="h-[74px] rounded-[6px] border border-[#121b2c] bg-[#091122]" />
          }
        >
          <UserSlot />
        </Suspense>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="flex flex-col gap-4 border-b border-[#121b2c] bg-[#020817] px-4 py-4 lg:hidden">
          <div className="flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#f8fafc] text-[14px] font-bold text-[#020817]">
                P
              </span>
              <span className="flex flex-col">
                <span className="text-[17px] font-semibold leading-5 tracking-tight text-[#f8fafc]">
                  Publio
                </span>
                <span className="text-[11px] leading-4 text-[#64748b]">
                  One idea. Every platform.
                </span>
              </span>
            </Link>
            <Suspense
              fallback={
                <div className="h-9 w-24 rounded-[6px] border border-[#121b2c] bg-[#091122]" />
              }
            >
              <UserSlot />
            </Suspense>
          </div>
          <Suspense
            fallback={<div className="h-9" aria-hidden="true" />}
          >
            <NavLinks orientation="horizontal" />
          </Suspense>
        </header>

        <main
          id="conteudo-principal"
          className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 lg:py-10"
        >
          <Suspense fallback={null}>
            <SetupNotice />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}
