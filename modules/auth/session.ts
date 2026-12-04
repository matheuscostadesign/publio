import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/modules/auth/auth";
import { isDatabaseConfigured } from "@/lib/env";

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
};

export type SessionState = {
  dbConfigured: boolean;
  user: AuthenticatedUser | null;
};

export async function getSessionState(): Promise<SessionState> {
  if (!isDatabaseConfigured()) {
    return { dbConfigured: false, user: null };
  }

  try {
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return { dbConfigured: true, user: null };
    }

    return {
      dbConfigured: true,
      user: {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
      },
    };
  } catch {
    return { dbConfigured: true, user: null };
  }
}

export async function requireUser(): Promise<AuthenticatedUser | null> {
  const state = await getSessionState();
  if (!state.dbConfigured) {
    return null;
  }
  if (!state.user) {
    redirect("/login");
  }
  return state.user;
}
