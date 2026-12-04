"use client";

import { useState } from "react";
import {
  SUPPORTED_LANGUAGES,
  SUPPORTED_TONES,
} from "@/modules/users/schemas";
import type { UserSettingsView } from "@/modules/users/settings-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export function SettingsForm({
  initialSettings,
  dbConfigured,
}: {
  initialSettings: UserSettingsView;
  dbConfigured: boolean;
}) {
  const [name, setName] = useState(initialSettings.name);
  const [defaultLanguage, setDefaultLanguage] = useState(
    initialSettings.defaultLanguage
  );
  const [defaultTone, setDefaultTone] = useState(initialSettings.defaultTone);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!dbConfigured) {
      setFeedback({
        type: "error",
        message: "Configure DATABASE_URL no .env para salvar alterações.",
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          defaultLanguage,
          defaultTone,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        settings?: UserSettingsView;
      };

      if (!response.ok) {
        setFeedback({
          type: "error",
          message: payload.error || "Não foi possível salvar as configurações.",
        });
        return;
      }

      if (payload.settings) {
        setName(payload.settings.name);
        setDefaultLanguage(payload.settings.defaultLanguage);
        setDefaultTone(payload.settings.defaultTone);
      }

      setFeedback({
        type: "success",
        message: "Configurações salvas com sucesso.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de rede ao salvar configurações.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-name"
            className="text-[14px] font-medium leading-5 text-[#f8fafc]"
          >
            Nome
          </label>
          <Input
            id="settings-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={saving || !dbConfigured}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-email"
            className="text-[14px] font-medium leading-5 text-[#f8fafc]"
          >
            E-mail da conta
          </label>
          <Input
            id="settings-email"
            value={initialSettings.email}
            disabled
            readOnly
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-language"
            className="text-[14px] font-medium leading-5 text-[#f8fafc]"
          >
            Idioma padrão de geração
          </label>
          <Select
            id="settings-language"
            value={defaultLanguage}
            onChange={(event) =>
              setDefaultLanguage(
                event.target.value as UserSettingsView["defaultLanguage"]
              )
            }
            disabled={saving || !dbConfigured}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="settings-tone"
            className="text-[14px] font-medium leading-5 text-[#f8fafc]"
          >
            Tom de comunicação padrão
          </label>
          <Select
            id="settings-tone"
            value={defaultTone}
            onChange={(event) =>
              setDefaultTone(
                event.target.value as UserSettingsView["defaultTone"]
              )
            }
            disabled={saving || !dbConfigured}
          >
            {SUPPORTED_TONES.map((tone) => (
              <option key={tone.value} value={tone.value}>
                {tone.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {feedback ? (
        <p
          role="status"
          className={
            feedback.type === "success"
              ? "rounded-[6px] border border-[#14532d] bg-[#052e16]/50 px-3 py-2 text-[14px] leading-5 text-[#bbf7d0]"
              : "rounded-[6px] border border-[#7f1d1d] bg-[#450a0a]/40 px-3 py-2 text-[14px] leading-5 text-[#fca5a5]"
          }
        >
          {feedback.message}
        </p>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" disabled={saving || !dbConfigured}>
          {saving ? "Salvando..." : "Salvar preferências"}
        </Button>
      </div>
    </form>
  );
}
