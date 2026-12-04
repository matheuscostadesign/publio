import "server-only";
import { getPrisma } from "@/lib/db";
import type { UpdateUserSettingsInput } from "@/modules/users/schemas";

export type UserSettingsView = {
  name: string;
  email: string;
  defaultLanguage: "pt-BR" | "en-US" | "es-ES";
  defaultTone:
    | "profissional"
    | "conversacional"
    | "tecnico"
    | "educativo"
    | "direto";
};

function normalizeLanguage(
  value?: string | null
): UserSettingsView["defaultLanguage"] {
  if (value === "en-US" || value === "es-ES" || value === "pt-BR") {
    return value;
  }
  return "pt-BR";
}

function normalizeTone(value?: string | null): UserSettingsView["defaultTone"] {
  if (
    value === "conversacional" ||
    value === "tecnico" ||
    value === "educativo" ||
    value === "direto" ||
    value === "profissional"
  ) {
    return value;
  }
  return "profissional";
}

export async function getUserSettings(
  userId: string
): Promise<UserSettingsView | null> {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      settings: {
        select: {
          defaultLanguage: true,
          defaultTone: true,
        },
      },
    },
  });

  if (!user) {
    return null;
  }

  return {
    name: user.name,
    email: user.email,
    defaultLanguage: normalizeLanguage(user.settings?.defaultLanguage),
    defaultTone: normalizeTone(user.settings?.defaultTone),
  };
}

export async function updateUserSettings(
  userId: string,
  input: UpdateUserSettingsInput
): Promise<UserSettingsView> {
  const prisma = getPrisma();

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { name: input.name },
      select: { name: true, email: true },
    });

    const settings = await tx.userSettings.upsert({
      where: { userId },
      create: {
        userId,
        defaultLanguage: input.defaultLanguage,
        defaultTone: input.defaultTone,
      },
      update: {
        defaultLanguage: input.defaultLanguage,
        defaultTone: input.defaultTone,
      },
      select: {
        defaultLanguage: true,
        defaultTone: true,
      },
    });

    return { user, settings };
  });

  return {
    name: updated.user.name,
    email: updated.user.email,
    defaultLanguage: normalizeLanguage(updated.settings.defaultLanguage),
    defaultTone: normalizeTone(updated.settings.defaultTone),
  };
}
