"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Article,
  Check,
  Link as LinkIcon,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { detectContentInputType } from "@/lib/url-safety";
import { PLATFORM_REGISTRY } from "@/modules/platforms/registry";
import type { TargetPlatformId } from "@/modules/platforms/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const INPUT_LABELS = {
  X_POST: "Link do X detectado",
  ARTICLE: "Link de artigo detectado",
  MANUAL_TEXT: "Texto manual",
} as const;

export function ContentComposer({
  dbConfigured,
  aiConfigured,
}: {
  dbConfigured: boolean;
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [manualText, setManualText] = useState("");
  const [fallbackRequired, setFallbackRequired] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<
    TargetPlatformId[]
  >(["LINKEDIN"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detection = useMemo(() => {
    if (!content.trim()) {
      return null;
    }
    return detectContentInputType(content);
  }, [content]);

  const hasInvalidUrl = Boolean(detection?.urlCheck && !detection.urlCheck.valid);
  const canSubmit =
    dbConfigured &&
    aiConfigured &&
    !submitting &&
    content.trim().length > 0 &&
    !hasInvalidUrl &&
    selectedPlatforms.length > 0 &&
    (!fallbackRequired || manualText.trim().length >= 20);

  function togglePlatform(id: TargetPlatformId, available: boolean) {
    if (!available) {
      return;
    }
    setSelectedPlatforms((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  function handleContentChange(value: string) {
    setContent(value);
    if (fallbackRequired) {
      setFallbackRequired(false);
      setManualText("");
    }
    if (error) {
      setError(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/content/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput: content.trim(),
          ...(fallbackRequired && manualText.trim()
            ? { manualText: manualText.trim() }
            : {}),
          platforms: selectedPlatforms.filter((p) => p === "LINKEDIN"),
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        fallbackToManual?: boolean;
        sourceId?: string;
      };

      if (!response.ok) {
        if (payload.fallbackToManual) {
          setFallbackRequired(true);
        }
        setError(
          payload.error || "Não foi possível processar o conteúdo informado."
        );
        return;
      }

      if (payload.sourceId) {
        router.push(`/editor/${payload.sourceId}`);
        router.refresh();
      }
    } catch {
      setError("Erro de rede ao enviar conteúdo para processamento.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="publio-source-input"
                className="text-[14px] font-medium leading-5 text-[#f8fafc]"
              >
                Conteúdo de referência (link do X, URL de artigo ou texto)
              </label>
              {detection ? (
                <Badge
                  variant={hasInvalidUrl ? "warning" : "highlight"}
                >
                  {detection.type === "MANUAL_TEXT" ? (
                    <Article size={14} aria-hidden="true" />
                  ) : (
                    <LinkIcon size={14} aria-hidden="true" />
                  )}
                  <span>{INPUT_LABELS[detection.type]}</span>
                </Badge>
              ) : null}
            </div>

            <Textarea
              id="publio-source-input"
              rows={5}
              value={content}
              onChange={(event) => handleContentChange(event.target.value)}
              disabled={submitting}
              placeholder="Cole um link de publicação do X (https://x.com/...), a URL de um artigo ou escreva sua ideia diretamente aqui..."
              aria-describedby="publio-source-help"
            />

            {hasInvalidUrl && detection?.urlCheck && !detection.urlCheck.valid ? (
              <p role="alert" className="text-[14px] leading-5 text-[#fde68a]">
                {detection.urlCheck.reason}
              </p>
            ) : (
              <p
                id="publio-source-help"
                className="text-[14px] leading-5 text-[#94a3b8]"
              >
                O Publio analisa o conteúdo original sem inventar dados e gera versões adaptadas por canal. Se a URL bloquear extração, o modo manual é liberado na hora.
              </p>
            )}
          </div>

          {fallbackRequired ? (
            <div className="flex flex-col gap-2 rounded-[6px] border border-[#78350f] bg-[#451a03]/25 p-4">
              <label
                htmlFor="publio-manual-fallback"
                className="text-[14px] font-medium leading-5 text-[#fef3c7]"
              >
                Cole o texto do conteúdo manualmente (mantendo a URL acima como referência)
              </label>
              <Textarea
                id="publio-manual-fallback"
                rows={5}
                value={manualText}
                onChange={(event) => setManualText(event.target.value)}
                disabled={submitting}
                placeholder="Cole aqui o texto completo da publicação ou artigo para continuar..."
              />
            </div>
          ) : null}

          <fieldset className="flex flex-col gap-3">
            <legend className="text-[14px] font-medium leading-5 text-[#f8fafc] mb-1">
              Plataformas de destino
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {PLATFORM_REGISTRY.map((platform) => {
                const selected = selectedPlatforms.includes(platform.id);
                const disabled = !platform.mvpAvailable || submitting;

                return (
                  <button
                    key={platform.id}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      togglePlatform(platform.id, platform.mvpAvailable)
                    }
                    aria-pressed={selected}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-[6px] border p-3 text-left transition-colors duration-150",
                      selected && platform.mvpAvailable
                        ? "border-[#c392f2] bg-[#aa60ee]/15 text-[#f8fafc]"
                        : "border-[#1e293b] bg-[#020817] text-[#94a3b8]",
                      !platform.mvpAvailable
                        ? "opacity-55 cursor-not-allowed"
                        : "cursor-pointer hover:border-[#2d3b55] hover:bg-[#111a29]/60"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-medium text-[#f8fafc]">
                          {platform.name}
                        </span>
                        {!platform.mvpAvailable ? (
                          <Badge variant="muted">
                            Fase {platform.plannedPhase}
                          </Badge>
                        ) : (
                          <Badge variant="highlight">MVP</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] leading-4 text-[#94a3b8]">
                        {platform.formatLabel}
                      </p>
                    </div>
                    {selected && platform.mvpAvailable ? (
                      <Check
                        size={16}
                        className="shrink-0 text-[#e0cbf8] mt-0.5"
                        aria-hidden="true"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {!aiConfigured ? (
            <p
              role="status"
              className="flex items-center gap-2 rounded-[6px] border border-[#78350f] bg-[#451a03]/25 px-3 py-2 text-[14px] leading-5 text-[#fde68a]"
            >
              <WarningCircle size={18} className="shrink-0" aria-hidden="true" />
              <span>
                Configure <code className="text-[#f8fafc]">OPENAI_API_KEY</code> no arquivo{" "}
                <code className="text-[#f8fafc]">.env</code> para ativar a análise e geração com IA.
              </span>
            </p>
          ) : null}

          {error ? (
            <p
              role="alert"
              className="rounded-[6px] border border-[#7f1d1d] bg-[#450a0a]/40 px-3 py-2 text-[14px] leading-5 text-[#fca5a5]"
            >
              {error}
            </p>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-[#121b2c] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[14px] leading-5 text-[#94a3b8]">
              {submitting
                ? "Analisando material original e gerando versão para LinkedIn..."
                : "Fluxo ativo no MVP: X / Artigo / Texto → LinkedIn."}
            </p>
            <Button type="submit" size="lg" disabled={!canSubmit}>
              <Sparkle size={18} aria-hidden="true" />
              <span>
                {submitting
                  ? "Processando..."
                  : fallbackRequired
                    ? "Processar com texto manual"
                    : "Gerar conteúdo"}
              </span>
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
