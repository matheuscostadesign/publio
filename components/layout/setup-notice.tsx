import { isDatabaseConfigured } from "@/lib/env";

export async function SetupNotice() {
  if (isDatabaseConfigured()) {
    return null;
  }

  return (
    <aside
      role="status"
      aria-label="Aviso de configuração do banco de dados"
      className="mb-8 rounded-[12px] border border-[#78350f] bg-[#451a03]/25 p-4 text-[14px] leading-5 text-[#fde68a]"
    >
      <p className="font-semibold text-[#fef3c7]">
        Banco de dados PostgreSQL ainda não configurado
      </p>
      <p className="mt-1 text-[#fde68a]/90">
        Copie <code className="rounded bg-[#020817] px-1.5 py-0.5 text-[#f8fafc]">.env.example</code> para{" "}
        <code className="rounded bg-[#020817] px-1.5 py-0.5 text-[#f8fafc]">.env</code>, informe uma{" "}
        <code className="rounded bg-[#020817] px-1.5 py-0.5 text-[#f8fafc]">DATABASE_URL</code> válida e execute{" "}
        <code className="rounded bg-[#020817] px-1.5 py-0.5 text-[#f8fafc]">npm run db:push</code> para habilitar autenticação, configurações e histórico real.
      </p>
    </aside>
  );
}
