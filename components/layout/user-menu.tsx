"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SignIn, SignOut, UserCircle } from "@phosphor-icons/react";
import { authClient } from "@/modules/auth/client";
import type { AuthenticatedUser } from "@/modules/auth/session";
import { Button } from "@/components/ui/button";

export function UserMenu({
  user,
  dbConfigured,
}: {
  user: AuthenticatedUser | null;
  dbConfigured: boolean;
}) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!dbConfigured) {
    return (
      <div className="rounded-[6px] border border-[#1e293b] bg-[#091122] p-3 text-[12px] leading-4 text-[#94a3b8]">
        Modo de configuração inicial
      </div>
    );
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="flex items-center justify-center gap-2 rounded-[6px] border border-[#1e293b] bg-[#111a29] px-3 py-2 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
      >
        <SignIn size={16} aria-hidden="true" />
        <span>Entrar</span>
      </Link>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-[6px] border border-[#121b2c] bg-[#091122] p-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <UserCircle
          size={20}
          className="shrink-0 text-[#f8fafc]"
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="truncate text-[14px] font-medium leading-5 text-[#f8fafc]">
            {user.name}
          </p>
          <p className="truncate text-[12px] leading-4 text-[#94a3b8]">
            {user.email}
          </p>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={handleSignOut}
        disabled={signingOut}
        className="w-full justify-center"
      >
        <SignOut size={15} aria-hidden="true" />
        <span>{signingOut ? "Saindo..." : "Sair"}</span>
      </Button>
    </div>
  );
}
