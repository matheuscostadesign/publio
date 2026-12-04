import { Suspense } from "react";
import { requireUser } from "@/modules/auth/session";
import {
  listUserSocialIntegrations,
  SOCIAL_INTEGRATION_CATALOG,
  type UserSocialIntegrationView,
} from "@/modules/social-integrations/catalog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const STATUS_LABEL: Record<UserSocialIntegrationView["status"], string> = {
  NOT_CONNECTED: "Não conectada",
  CONNECTED: "Conectada",
  EXPIRED: "Token expirado",
  REVOKED: "Revogada",
  ERROR: "Erro de conexão",
};

async function IntegrationsContent() {
  const user = await requireUser();

  const integrations: UserSocialIntegrationView[] = user
    ? await listUserSocialIntegrations(user.id)
    : SOCIAL_INTEGRATION_CATALOG.map((item) => ({
        ...item,
        status: "NOT_CONNECTED",
        accountName: null,
        connectedAt: null,
      }));

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {integrations.map((integration) => (
        <Card key={integration.platform} className="flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>{integration.name}</CardTitle>
              <Badge variant="muted">
                {STATUS_LABEL[integration.status]} · Fase {integration.plannedPhase}
              </Badge>
            </div>
            <CardDescription>{integration.notes}</CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-3 rounded-[6px] border border-[#121b2c] bg-[#020817] p-3 text-[13px]">
              <div>
                <dt className="text-[#94a3b8]">Método</dt>
                <dd className="mt-0.5 font-medium text-[#f8fafc]">
                  {integration.authMethod}
                </dd>
              </div>
              <div>
                <dt className="text-[#94a3b8]">Conta conectada</dt>
                <dd className="mt-0.5 font-medium text-[#f8fafc]">
                  {integration.accountName ?? "Nenhuma"}
                </dd>
              </div>
              <div>
                <dt className="text-[#94a3b8]">Data da conexão</dt>
                <dd className="mt-0.5 font-medium text-[#f8fafc]">
                  {integration.connectedAt
                    ? new Intl.DateTimeFormat("pt-BR", {
                        dateStyle: "short",
                      }).format(integration.connectedAt)
                    : "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[#94a3b8]">Publicação oficial</dt>
                <dd className="mt-0.5 font-medium text-[#f8fafc]">
                  Não implementada
                </dd>
              </div>
            </dl>

            <Button type="button" variant="secondary" disabled className="w-full">
              Conectar via OAuth (Fase 5)
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function IntegrationsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#f8fafc]">
          Integrações
        </h1>
        <p className="text-[16px] leading-6 text-[#94a3b8]">
          Gerencie suas conexões OAuth oficiais por plataforma. Nenhuma conexão ou publicação é simulada; as integrações oficiais entram na Fase 5.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-56 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
            <div className="h-56 rounded-[12px] border border-[#121b2c] bg-[#091122]" />
          </div>
        }
      >
        <IntegrationsContent />
      </Suspense>
    </div>
  );
}
