import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#020817] text-[#94a3b8] flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md flex flex-col gap-8">
        <header className="flex flex-col items-center gap-2 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#f8fafc] text-[15px] font-bold text-[#020817]">
              P
            </span>
            <span className="text-[28px] font-semibold tracking-tight text-brand-gradient">
              Publio
            </span>
          </Link>
          <p className="text-[14px] leading-5 text-[#94a3b8]">
            One idea. Every platform.
          </p>
        </header>

        <main className="rounded-[12px] border border-[#121b2c] bg-[#091122] p-6 sm:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
