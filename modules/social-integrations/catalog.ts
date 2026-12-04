import "server-only";
import { getPrisma } from "@/lib/db";

export type SocialPlatformId =
  | "X"
  | "LINKEDIN"
  | "INSTAGRAM"
  | "YOUTUBE"
  | "TIKTOK"
  | "PINTEREST";

export type SocialIntegrationCatalogItem = {
  platform: SocialPlatformId;
  name: string;
  authMethod: string;
  scopes: string[];
  implemented: boolean;
  plannedPhase: 5;
  notes: string;
};

export const SOCIAL_INTEGRATION_CATALOG: readonly SocialIntegrationCatalogItem[] =
  [
    {
      platform: "X",
      name: "X (Twitter)",
      authMethod: "OAuth 2.0 PKCE",
      scopes: ["tweet.read", "tweet.write", "users.read", "offline.access"],
      implemented: false,
      plannedPhase: 5,
      notes: "Requer aplicativo aprovado no X Developer Portal.",
    },
    {
      platform: "LINKEDIN",
      name: "LinkedIn",
      authMethod: "OAuth 2.0",
      scopes: ["openid", "profile", "w_member_social"],
      implemented: false,
      plannedPhase: 5,
      notes: "Publicação oficial depende do produto Share on LinkedIn.",
    },
    {
      platform: "INSTAGRAM",
      name: "Instagram",
      authMethod: "Meta Graph API (OAuth 2.0)",
      scopes: [
        "instagram_basic",
        "instagram_content_publish",
        "pages_show_list",
      ],
      implemented: false,
      plannedPhase: 5,
      notes: "Exige conta Instagram Profissional vinculada a Página Meta.",
    },
    {
      platform: "YOUTUBE",
      name: "YouTube",
      authMethod: "Google OAuth 2.0",
      scopes: ["youtube.upload", "youtube.readonly"],
      implemented: false,
      plannedPhase: 5,
      notes: "Publicação via YouTube Data API v3 aplicável a mídia de vídeo.",
    },
    {
      platform: "TIKTOK",
      name: "TikTok",
      authMethod: "TikTok Login Kit / Content Posting API",
      scopes: ["user.info.basic", "video.publish"],
      implemented: false,
      plannedPhase: 5,
      notes: "Sujeito à aprovação da Content Posting API.",
    },
    {
      platform: "PINTEREST",
      name: "Pinterest",
      authMethod: "Pinterest OAuth 2.0 (API v5)",
      scopes: ["boards:read", "pins:read", "pins:write"],
      implemented: false,
      plannedPhase: 5,
      notes: "Criação de Pins exige mídia e quadro selecionado.",
    },
  ] as const;

export type UserSocialIntegrationView = SocialIntegrationCatalogItem & {
  status: "NOT_CONNECTED" | "CONNECTED" | "EXPIRED" | "REVOKED" | "ERROR";
  accountName: string | null;
  connectedAt: Date | null;
};

export async function listUserSocialIntegrations(
  userId: string
): Promise<UserSocialIntegrationView[]> {
  const prisma = getPrisma();
  const accounts = await prisma.socialAccount.findMany({
    where: { userId },
    select: {
      platform: true,
      accountName: true,
      status: true,
      createdAt: true,
    },
  });

  const byPlatform = new Map(
    accounts.map((acc) => [acc.platform, acc])
  );

  return SOCIAL_INTEGRATION_CATALOG.map((item) => {
    const account = byPlatform.get(item.platform);
    return {
      ...item,
      status: account ? account.status : "NOT_CONNECTED",
      accountName: account ? account.accountName : null,
      connectedAt: account ? account.createdAt : null,
    };
  });
}
