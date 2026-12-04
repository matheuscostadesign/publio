"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/modules/auth/client";
import { formatAuthErrorMessage } from "@/modules/auth/error-messages";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm({ dbConfigured }: { dbConfigured: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!dbConfigured) {
      setError(
        "Configure DATABASE_URL no arquivo .env antes de autenticar usuários."
      );
      return;
    }

    setLoading(true);
    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(
          formatAuthErrorMessage(
            result.error,
            "Não foi possível entrar. Verifique e-mail e senha."
          )
        );
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Erro de conexão ao tentar autenticar.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="login-email"
          className="text-[14px] font-medium leading-5 text-[#f8fafc]"
        >
          E-mail
        </label>
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="voce@empresa.com"
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="login-password"
          className="text-[14px] font-medium leading-5 text-[#f8fafc]"
        >
          Senha
        </label>
        <Input
          id="login-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mínimo 8 caracteres"
          disabled={loading}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-[6px] border border-[#7f1d1d] bg-[#450a0a]/40 px-3 py-2 text-[14px] leading-5 text-[#fca5a5]"
        >
          {error}
        </p>
      ) : null}

      <Button
        type="submit"
        size="lg"
        disabled={loading || !dbConfigured}
        className="mt-2 w-full"
      >
        {loading ? "Entrando..." : "Entrar no Publio"}
      </Button>

      <p className="text-center text-[14px] leading-5 text-[#94a3b8]">
        Ainda não tem conta?{" "}
        <Link
          href="/register"
          className="font-medium text-[#c392f2] underline underline-offset-4 hover:text-[#e0cbf8]"
        >
          Criar conta
        </Link>
      </p>
    </form>
  );
}
