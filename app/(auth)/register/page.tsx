import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSessionState } from "@/modules/auth/session";
import { RegisterForm } from "@/components/publio/register-form";

async function RegisterContent() {
  const { dbConfigured, user } = await getSessionState();

  if (dbConfigured && user) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[20px] font-semibold leading-7 text-[#f8fafc]">
          Criar conta no Publio
        </h1>
        <p className="text-[14px] leading-5 text-[#94a3b8]">
          Comece a reaproveitar conteúdos de forma estruturada e rápida.
        </p>
      </div>

      {!dbConfigured ? (
        <p
          role="status"
          className="rounded-[6px] border border-[#78350f] bg-[#451a03]/30 px-3 py-2 text-[14px] leading-5 text-[#fde68a]"
        >
          Configure <code className="text-[#f8fafc]">DATABASE_URL</code> no{" "}
          <code className="text-[#f8fafc]">.env</code> e execute{" "}
          <code className="text-[#f8fafc]">npm run db:push</code> para habilitar o cadastro.
        </p>
      ) : null}

      <RegisterForm dbConfigured={dbConfigured} />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="h-72 rounded-[6px] bg-[#020817]" aria-busy="true" />
      }
    >
      <RegisterContent />
    </Suspense>
  );
}
