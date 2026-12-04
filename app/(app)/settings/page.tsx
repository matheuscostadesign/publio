import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/modules/auth/session";
import {
  getUserSettings,
  type UserSettingsView,
} from "@/modules/users/settings-service";
import { SettingsForm } from "@/components/publio/settings-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

async function SettingsContent() {
  const user = await requireUser();

  const settings: UserSettingsView =
    (user ? await getUserSettings(user.id) : null) ?? {
      name: user?.name ?? "",
      email: user?.email ?? "",
      defaultLanguage: "pt-BR",
      defaultTone: "profissional",
    };

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Perfil e preferências de geração</CardTitle>
          <CardDescription>
            Defina seu nome de exibição, idioma padrão e tom utilizado nas próximas gerações de conteúdo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm
            initialSettings={settings}
            dbConfigured={Boolean(user)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Integrações sociais</CardTitle>
          <CardDescription>
            Visualize e gerencie o status real das conexões OAuth com redes sociais na página dedicada.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/integrations"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-4 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
          >
            Gerenciar integrações
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#f8fafc]">
          Configurações
        </h1>
        <p className="text-[16px] leading-6 text-[#94a3b8]">
          Ajuste suas informações de conta e preferências padrão de criação.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="h-72 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
        }
      >
        <SettingsContent />
      </Suspense>
    </div>
  );
}
