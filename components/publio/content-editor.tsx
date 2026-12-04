"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  ArrowsClockwise,
  Check,
  Copy,
  FloppyDisk,
  Sparkle,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { validateExternalUrl } from "@/lib/url-safety";
import type {
  EditorContentVersion,
  SourceEditorData,
} from "@/modules/ai-generation/editor-service";
import type { RefineContentInput } from "@/modules/ai-generation/schemas";
import { LINKEDIN_MAX_CHARS } from "@/modules/platforms/linkedin";
import { SUPPORTED_TONES } from "@/modules/users/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const STYLE_OPTIONS = [
  { value: "analise_direta", label: "Análise direta" },
  { value: "storytelling", label: "Storytelling" },
  { value: "lista_pratica", label: "Lista prática" },
  { value: "provocacao_construtiva", label: "Provocação construtiva" },
] as const;

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Rascunho",
  READY: "Pronto",
  PUBLISHED: "Publicado",
  ARCHIVED: "Arquivado",
};

export function ContentEditor({
  initialData,
  aiConfigured,
}: {
  initialData: SourceEditorData;
  aiConfigured: boolean;
}) {
  const [versions, setVersions] = useState<EditorContentVersion[]>(
    initialData.generatedContents
  );

  const platforms = useMemo(
    () => Array.from(new Set(versions.map((item) => item.platform))),
    [versions]
  );

  const [selectedPlatform, setSelectedPlatform] = useState<string>(
    platforms[0] ?? "LINKEDIN"
  );

  const platformVersions = useMemo(
    () =>
      versions
        .filter((item) => item.platform === selectedPlatform)
        .sort((a, b) => b.version - a.version),
    [versions, selectedPlatform]
  );

  const [selectedVersionId, setSelectedVersionId] = useState<string>(
    platformVersions[0]?.id ?? ""
  );

  const activeItem =
    platformVersions.find((item) => item.id === selectedVersionId) ??
    platformVersions[0] ??
    null;

  const [title, setTitle] = useState(activeItem?.title ?? "");
  const [content, setContent] = useState(activeItem?.content ?? "");
  const [tone, setTone] = useState<NonNullable<RefineContentInput["tone"]>>(
    "profissional"
  );
  const [style, setStyle] = useState<NonNullable<RefineContentInput["style"]>>(
    "analise_direta"
  );
  const [saving, setSaving] = useState(false);
  const [refining, setRefining] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const safeExternalUrl = useMemo(() => {
    if (!initialData.source.sourceUrl) {
      return null;
    }
    const check = validateExternalUrl(initialData.source.sourceUrl);
    return check.valid ? check.url.toString() : null;
  }, [initialData.source.sourceUrl]);

  function selectVersion(item: EditorContentVersion) {
    setSelectedVersionId(item.id);
    setTitle(item.title ?? "");
    setContent(item.content);
    setFeedback(null);
  }

  function handleSelectPlatform(platform: string) {
    setSelectedPlatform(platform);
    const next = versions
      .filter((item) => item.platform === platform)
      .sort((a, b) => b.version - a.version)[0];
    if (next) {
      selectVersion(next);
    }
  }

  async function handleCopy() {
    if (!content.trim()) {
      return;
    }
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFeedback({
        type: "error",
        message: "Não foi possível copiar para a área de transferência.",
      });
    }
  }

  async function handleSave(nextStatus: "DRAFT" | "READY") {
    if (!activeItem) {
      return;
    }
    setSaving(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/content/${activeItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          content: content.trim(),
          status: nextStatus,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        item?: EditorContentVersion;
      };

      if (!response.ok || !payload.item) {
        setFeedback({
          type: "error",
          message: payload.error || "Não foi possível salvar as alterações.",
        });
        return;
      }

      const saved = payload.item;
      setVersions((prev) =>
        prev.map((entry) => (entry.id === saved.id ? saved : entry))
      );
      setFeedback({
        type: "success",
        message:
          nextStatus === "READY"
            ? "Conteúdo salvo e marcado como pronto."
            : "Rascunho salvo com sucesso.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de rede ao salvar conteúdo.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleRefine(input: RefineContentInput) {
    if (!activeItem || !aiConfigured) {
      return;
    }

    setRefining(true);
    setFeedback(null);

    try {
      const response = await fetch(`/api/content/${activeItem.id}/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const payload = (await response.json()) as {
        error?: string;
        item?: EditorContentVersion;
      };

      if (!response.ok || !payload.item) {
        setFeedback({
          type: "error",
          message:
            payload.error || "Não foi possível gerar uma nova variação.",
        });
        return;
      }

      const created = payload.item;
      setVersions((prev) => [created, ...prev]);
      selectVersion(created);
      setFeedback({
        type: "success",
        message: `Nova versão v${created.version} gerada com sucesso.`,
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Erro de rede ao solicitar revisão à IA.",
      });
    } finally {
      setRefining(false);
    }
  }

  if (!activeItem) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Nenhuma versão gerada</CardTitle>
          <CardDescription>
            Esta origem ainda não possui versões geradas. Volte ao Dashboard para processar novamente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-4 text-[14px] font-medium text-[#020817]"
          >
            Voltar ao Dashboard
          </Link>
        </CardContent>
      </Card>
    );
  }

  const charCount = content.length;
  const overLinkedInLimit =
    selectedPlatform === "LINKEDIN" && charCount > LINKEDIN_MAX_CHARS;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="flex flex-col gap-6 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Plataformas geradas">
            {platforms.map((platform) => (
              <button
                key={platform}
                type="button"
                role="tab"
                aria-selected={selectedPlatform === platform}
                onClick={() => handleSelectPlatform(platform)}
                className={cn(
                  "rounded-[6px] border px-3 py-1.5 text-[14px] font-medium transition-colors duration-150 cursor-pointer",
                  selectedPlatform === platform
                    ? "border-[#c392f2] bg-[#aa60ee]/15 text-[#e0cbf8]"
                    : "border-[#1e293b] bg-[#091122] text-[#94a3b8] hover:text-[#f8fafc]"
                )}
              >
                {platform}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="editor-version-select" className="text-[13px] text-[#94a3b8]">
              Versão
            </label>
            <Select
              id="editor-version-select"
              value={activeItem.id}
              onChange={(event) => {
                const match = platformVersions.find(
                  (item) => item.id === event.target.value
                );
                if (match) {
                  selectVersion(match);
                }
              }}
              className="w-auto min-w-[140px]"
            >
              {platformVersions.map((item) => (
                <option key={item.id} value={item.id}>
                  v{item.version} · {STATUS_LABELS[item.status] ?? item.status}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <Card>
          <CardContent className="p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="editor-title"
                className="text-[14px] font-medium leading-5 text-[#f8fafc]"
              >
                Título de referência / gancho
              </label>
              <Input
                id="editor-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                disabled={saving || refining}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="editor-content"
                  className="text-[14px] font-medium leading-5 text-[#f8fafc]"
                >
                  Texto da publicação ({selectedPlatform})
                </label>
                <span
                  className={cn(
                    "text-[12px]",
                    overLinkedInLimit ? "text-[#fca5a5]" : "text-[#94a3b8]"
                  )}
                >
                  {charCount}
                  {selectedPlatform === "LINKEDIN"
                    ? ` / ${LINKEDIN_MAX_CHARS} caracteres`
                    : " caracteres"}
                </span>
              </div>
              <Textarea
                id="editor-content"
                rows={14}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                disabled={saving || refining}
              />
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

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#121b2c] pt-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleCopy}
                  disabled={!content.trim()}
                >
                  {copied ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Copy size={16} aria-hidden="true" />
                  )}
                  <span>{copied ? "Copiado!" : "Copiar texto"}</span>
                </Button>

                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => handleSave("DRAFT")}
                  disabled={saving || refining || !content.trim()}
                >
                  <FloppyDisk size={16} aria-hidden="true" />
                  <span>{saving ? "Salvando..." : "Salvar rascunho"}</span>
                </Button>
              </div>

              <Button
                type="button"
                variant="primary"
                onClick={() => handleSave("READY")}
                disabled={saving || refining || !content.trim()}
              >
                <Check size={16} aria-hidden="true" />
                <span>Marcar como pronto</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Refinar com inteligência artificial</CardTitle>
            <CardDescription>
              Cada solicitação cria uma nova versão preservando o histórico de edições anteriores.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={refining || saving || !aiConfigured}
                onClick={() => handleRefine({ action: "regenerate" })}
              >
                <ArrowsClockwise size={15} aria-hidden="true" />
                <span>Regenerar</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={refining || saving || !aiConfigured}
                onClick={() => handleRefine({ action: "shorten" })}
              >
                <span>Encurtar</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={refining || saving || !aiConfigured}
                onClick={() => handleRefine({ action: "expand" })}
              >
                <span>Expandir</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={refining || saving || !aiConfigured}
                onClick={() => handleRefine({ action: "new_approach" })}
              >
                <Sparkle size={15} aria-hidden="true" />
                <span>Nova abordagem</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[#121b2c] pt-4 sm:grid-cols-2">
              <div className="flex items-end gap-2">
                <div className="flex-1 flex flex-col gap-1">
                  <label htmlFor="refine-tone" className="text-[13px] text-[#94a3b8]">
                    Ajustar tom
                  </label>
                  <Select
                    id="refine-tone"
                    value={tone}
                    onChange={(event) =>
                      setTone(
                        event.target.value as NonNullable<
                          RefineContentInput["tone"]
                        >
                      )
                    }
                    disabled={refining || saving}
                  >
                    {SUPPORTED_TONES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={refining || saving || !aiConfigured}
                  onClick={() => handleRefine({ action: "adjust_tone", tone })}
                >
                  Aplicar tom
                </Button>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1 flex flex-col gap-1">
                  <label htmlFor="refine-style" className="text-[13px] text-[#94a3b8]">
                    Alterar estilo
                  </label>
                  <Select
                    id="refine-style"
                    value={style}
                    onChange={(event) =>
                      setStyle(
                        event.target.value as NonNullable<
                          RefineContentInput["style"]
                        >
                      )
                    }
                    disabled={refining || saving}
                  >
                    {STYLE_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={refining || saving || !aiConfigured}
                  onClick={() => handleRefine({ action: "change_style", style })}
                >
                  Aplicar estilo
                </Button>
              </div>
            </div>

            {refining ? (
              <p className="text-[14px] text-[#f8fafc]" role="status">
                Gerando nova variação com IA...
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <aside className="flex flex-col gap-6 lg:col-span-4">
        <Card>
          <CardHeader>
            <CardTitle>Análise do conteúdo original</CardTitle>
            <CardDescription>
              Elementos extraídos para orientar a geração sem distorcer fatos.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-[14px] leading-5">
            {initialData.analysis ? (
              <>
                <div>
                  <p className="text-[12px] uppercase tracking-wider text-[#94a3b8]">
                    Assunto principal
                  </p>
                  <p className="mt-1 font-medium text-[#f8fafc]">
                    {initialData.analysis.mainSubject}
                  </p>
                </div>

                <div>
                  <p className="text-[12px] uppercase tracking-wider text-[#94a3b8]">
                    Ideias centrais
                  </p>
                  <ul className="mt-1 list-disc pl-4 space-y-1 text-[#cbd5e1]">
                    {initialData.analysis.centralIdeas.map((idea) => (
                      <li key={idea}>{idea}</li>
                    ))}
                  </ul>
                </div>

                {initialData.analysis.arguments.length > 0 ? (
                  <div>
                    <p className="text-[12px] uppercase tracking-wider text-[#94a3b8]">
                      Argumentos
                    </p>
                    <ul className="mt-1 list-disc pl-4 space-y-1 text-[#cbd5e1]">
                      {initialData.analysis.arguments.map((arg) => (
                        <li key={arg}>{arg}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 rounded-[6px] border border-[#121b2c] bg-[#020817] p-3">
                  <div>
                    <p className="text-[12px] text-[#94a3b8]">Público-alvo</p>
                    <p className="text-[#f8fafc]">
                      {initialData.analysis.targetAudience}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#94a3b8]">Tom identificado</p>
                    <p className="text-[#f8fafc]">{initialData.analysis.tone}</p>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-[#94a3b8]">
                Nenhuma análise estruturada registrada para esta origem.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Material de origem</CardTitle>
            <CardDescription>
              <Badge variant="default">{initialData.source.sourceType}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-[14px] leading-5">
            {safeExternalUrl ? (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#f8fafc] underline underline-offset-4 break-all hover:text-[#cbd5e1]"
              >
                <span className="truncate">{safeExternalUrl}</span>
                <ArrowSquareOut size={15} className="shrink-0" aria-hidden="true" />
              </a>
            ) : null}

            <div className="max-h-64 overflow-y-auto rounded-[6px] border border-[#121b2c] bg-[#020817] p-3 text-[13px] leading-5 text-[#94a3b8] whitespace-pre-wrap">
              {initialData.source.extractedText ??
                initialData.source.originalText ??
                "Sem texto disponível."}
            </div>
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
