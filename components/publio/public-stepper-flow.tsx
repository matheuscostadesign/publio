"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Article,
  Check,
  Copy,
  Link as LinkIcon,
  Sparkle,
  WarningCircle,
} from "@phosphor-icons/react";
import { cn } from "@/lib/cn";
import { detectContentInputType } from "@/lib/url-safety";
import type { ContentAnalysis } from "@/modules/content-analysis/schemas";
import { LINKEDIN_MAX_CHARS } from "@/modules/platforms/linkedin";
import { PLATFORM_REGISTRY } from "@/modules/platforms/registry";
import type { TargetPlatformId } from "@/modules/platforms/types";
import {
  SUPPORTED_LANGUAGES,
  SUPPORTED_TONES,
} from "@/modules/users/schemas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type StepNumber = 1 | 2 | 3;

const INPUT_LABELS = {
  X_POST: "Link do X",
  ARTICLE: "Artigo",
  MANUAL_TEXT: "Texto manual",
} as const;

export function PublicStepperFlow({
  isAuthenticated,
  dbConfigured,
  aiConfigured,
}: {
  isAuthenticated: boolean;
  dbConfigured: boolean;
  aiConfigured: boolean;
}) {
  const [step, setStep] = useState<StepNumber>(1);
  const [rawInput, setRawInput] = useState("");
  const [manualText, setManualText] = useState("");
  const [fallbackRequired, setFallbackRequired] = useState(false);
  const [selectedPlatforms, setSelectedPlatforms] = useState<
    TargetPlatformId[]
  >(["LINKEDIN"]);
  const [tone, setTone] = useState<
    "profissional" | "conversacional" | "tecnico" | "educativo" | "direto"
  >("profissional");
  const [language, setLanguage] = useState<"pt-BR" | "en-US" | "es-ES">(
    "pt-BR"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resultTitle, setResultTitle] = useState("");
  const [resultContent, setResultContent] = useState("");
  const [resultAnalysis, setResultAnalysis] = useState<ContentAnalysis | null>(
    null
  );
  const [savedSourceId, setSavedSourceId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const detection = useMemo(() => {
    if (!rawInput.trim()) {
      return null;
    }
    return detectContentInputType(rawInput);
  }, [rawInput]);

  const hasInvalidUrl = Boolean(detection?.urlCheck && !detection.urlCheck.valid);

  function handleInputChange(value: string) {
    setRawInput(value);
    if (fallbackRequired) {
      setFallbackRequired(false);
      setManualText("");
    }
    if (error) {
      setError(null);
    }
  }

  async function handlePasteFromClipboard() {
    setError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleInputChange(text.trim());
      }
    } catch {
      setError(
        "Não foi possível acessar a área de transferência automaticamente. Cole com Ctrl+V."
      );
    }
  }

  function handleContinueFromStep1(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = rawInput.trim();
    if (!trimmed) {
      setError("Cole um link ou digite uma ideia para continuar.");
      return;
    }

    if (hasInvalidUrl && detection?.urlCheck && !detection.urlCheck.valid) {
      setError(detection.urlCheck.reason);
      return;
    }

    if (detection?.type === "MANUAL_TEXT" && trimmed.length < 20) {
      setError("Para texto livre, informe pelo menos 20 caracteres.");
      return;
    }

    setStep(2);
  }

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

  async function handleGenerate() {
    if (!aiConfigured || submitting || selectedPlatforms.length === 0) {
      return;
    }

    setError(null);
    setSubmitting(true);

    const useAuthenticatedEndpoint = isAuthenticated && dbConfigured;
    const endpoint = useAuthenticatedEndpoint
      ? "/api/content/process"
      : "/api/content/public";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawInput: rawInput.trim(),
          ...(fallbackRequired && manualText.trim()
            ? { manualText: manualText.trim() }
            : {}),
          platforms: selectedPlatforms.filter((p) => p === "LINKEDIN"),
          tone,
          language,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        fallbackToManual?: boolean;
        sourceId?: string;
        analysis?: ContentAnalysis;
        generatedContents?: {
          title: string | null;
          content: string;
        }[];
        generatedContent?: {
          title: string;
          content: string;
        };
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

      const generated =
        payload.generatedContent ?? payload.generatedContents?.[0];

      if (!generated) {
        setError("Nenhum conteúdo foi retornado pelo processamento.");
        return;
      }

      setResultTitle(generated.title ?? "");
      setResultContent(generated.content);
      setResultAnalysis(payload.analysis ?? null);
      setSavedSourceId(payload.sourceId ?? null);
      setStep(3);
    } catch {
      setError("Erro de conexão ao processar o conteúdo.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy() {
    if (!resultContent.trim()) {
      return;
    }
    try {
      await navigator.clipboard.writeText(resultContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Não foi possível copiar o conteúdo automaticamente.");
    }
  }

  function handleReset() {
    setStep(1);
    setRawInput("");
    setManualText("");
    setFallbackRequired(false);
    setError(null);
    setResultTitle("");
    setResultContent("");
    setResultAnalysis(null);
    setSavedSourceId(null);
  }

  if (step === 1) {
    return (
      <section
        aria-label="Entrada inicial de conteúdo"
        className="w-full max-w-2xl mx-auto flex flex-col items-center text-center gap-6"
      >
        <div className="flex flex-col gap-3">
          <h1 className="text-[44px] font-semibold leading-none tracking-tight text-brand-gradient sm:text-[60px]">
            Publio
          </h1>
          <p className="text-[16px] leading-6 text-[#94a3b8] sm:text-[18px]">
            Transforme links do X, artigos ou ideias em conteúdo adaptado para cada plataforma.
          </p>
        </div>

        <form
          onSubmit={handleContinueFromStep1}
          className="w-full flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="flex-1 flex items-center gap-2 h-12 rounded-[12px] border border-[#1e293b] bg-[#020817] px-3.5 transition-colors duration-150 focus-within:border-[#c392f2]">
            <LinkIcon
              size={18}
              className="shrink-0 text-[#64748b]"
              aria-hidden="true"
            />
            <label htmlFor="publio-hero-input" className="sr-only">
              Cole o link ou digite sua ideia
            </label>
            <input
              id="publio-hero-input"
              type="text"
              value={rawInput}
              onChange={(event) => handleInputChange(event.target.value)}
              placeholder="Cole o link do X, artigo ou escreva sua ideia..."
              className="flex-1 min-w-0 bg-transparent text-[15px] text-[#f8fafc] placeholder:text-[#64748b] focus:outline-none"
            />
            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="shrink-0 rounded-[6px] bg-[#111a29] px-3 py-1 text-[13px] font-medium text-[#cbd5e1] transition-colors duration-150 hover:bg-[#192438] hover:text-[#f8fafc] cursor-pointer"
            >
              Colar
            </button>
          </div>

          <Button
            type="submit"
            size="lg"
            className="h-12 rounded-[12px] px-6 shrink-0"
          >
            <span>Continuar</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Button>
        </form>

        {error ? (
          <p role="alert" className="text-[14px] leading-5 text-[#fca5a5]">
            {error}
          </p>
        ) : (
          <p className="text-[13px] leading-5 text-[#64748b]">
            Suporta links do X (Twitter), URLs de artigos públicos e texto colado manualmente.
          </p>
        )}
      </section>
    );
  }

  return (
    <section
      aria-label="Fluxo guiado de criação"
      className="w-full max-w-3xl mx-auto flex flex-col gap-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            setError(null);
            setStep(step === 3 ? 2 : 1);
          }}
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#94a3b8] hover:text-[#f8fafc] transition-colors duration-150 cursor-pointer"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Voltar</span>
        </button>

        <ol className="flex items-center gap-2 text-[13px]" aria-label="Etapas">
          <li className="rounded-[6px] px-2.5 py-1 border border-[#121b2c] bg-[#091122] text-[#94a3b8]">
            1. Origem
          </li>
          <li
            className={cn(
              "rounded-[6px] px-2.5 py-1 border",
              step === 2
                ? "border-[#c392f2] bg-[#aa60ee]/15 text-[#e0cbf8]"
                : "border-[#121b2c] bg-[#091122] text-[#94a3b8]"
            )}
          >
            2. Configuração
          </li>
          <li
            className={cn(
              "rounded-[6px] px-2.5 py-1 border",
              step === 3
                ? "border-[#c392f2] bg-[#aa60ee]/15 text-[#e0cbf8]"
                : "border-[#121b2c] bg-[#091122] text-[#94a3b8]"
            )}
          >
            3. Resultado
          </li>
        </ol>
      </div>

      {step === 2 ? (
        <Card>
          <CardContent className="p-6 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-medium text-[#f8fafc]">
                  Conteúdo de origem
                </span>
                {detection ? (
                  <Badge variant="highlight">
                    {detection.type === "MANUAL_TEXT" ? (
                      <Article size={14} aria-hidden="true" />
                    ) : (
                      <LinkIcon size={14} aria-hidden="true" />
                    )}
                    <span>{INPUT_LABELS[detection.type]}</span>
                  </Badge>
                ) : null}
              </div>

              <div className="rounded-[6px] border border-[#1e293b] bg-[#020817] p-3 text-[14px] text-[#cbd5e1] break-words">
                {rawInput}
              </div>
            </div>

            {fallbackRequired ? (
              <div className="flex flex-col gap-2 rounded-[6px] border border-[#78350f] bg-[#451a03]/25 p-4">
                <label
                  htmlFor="step2-manual-fallback"
                  className="text-[14px] font-medium text-[#fef3c7]"
                >
                  Cole o texto manualmente abaixo para continuar (mantendo a URL como referência)
                </label>
                <Textarea
                  id="step2-manual-fallback"
                  rows={5}
                  value={manualText}
                  onChange={(event) => setManualText(event.target.value)}
                  disabled={submitting}
                  placeholder="Cole aqui o texto da publicação ou artigo..."
                />
              </div>
            ) : null}

            <fieldset className="flex flex-col gap-3">
              <legend className="text-[14px] font-medium text-[#f8fafc] mb-1">
                Plataforma de destino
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
                            <Badge variant="highlight">Ativa</Badge>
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="step2-tone"
                  className="text-[14px] font-medium text-[#f8fafc]"
                >
                  Tom de comunicação
                </label>
                <Select
                  id="step2-tone"
                  value={tone}
                  onChange={(event) =>
                    setTone(event.target.value as typeof tone)
                  }
                  disabled={submitting}
                >
                  {SUPPORTED_TONES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="step2-language"
                  className="text-[14px] font-medium text-[#f8fafc]"
                >
                  Idioma
                </label>
                <Select
                  id="step2-language"
                  value={language}
                  onChange={(event) =>
                    setLanguage(event.target.value as typeof language)
                  }
                  disabled={submitting}
                >
                  {SUPPORTED_LANGUAGES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {!aiConfigured ? (
              <p
                role="status"
                className="flex items-center gap-2 rounded-[6px] border border-[#78350f] bg-[#451a03]/25 px-3 py-2 text-[14px] leading-5 text-[#fde68a]"
              >
                <WarningCircle
                  size={18}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <span>
                  Configure <code className="text-[#f8fafc]">OPENAI_API_KEY</code> no{" "}
                  <code className="text-[#f8fafc]">.env</code> para habilitar a geração com IA.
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
              <p className="text-[13px] text-[#94a3b8]">
                {submitting
                  ? "Analisando conteúdo e adaptando para LinkedIn..."
                  : isAuthenticated
                    ? "O resultado será salvo automaticamente no seu histórico."
                    : "Geração instantânea. Crie uma conta depois se quiser salvar no histórico."}
              </p>
              <Button
                type="button"
                size="lg"
                disabled={
                  !aiConfigured ||
                  submitting ||
                  selectedPlatforms.length === 0 ||
                  (fallbackRequired && manualText.trim().length < 20)
                }
                onClick={handleGenerate}
              >
                <Sparkle size={18} aria-hidden="true" />
                <span>
                  {submitting
                    ? "Gerando..."
                    : fallbackRequired
                      ? "Processar com texto manual"
                      : "Gerar conteúdo"}
                </span>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <CardContent className="p-6 flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="highlight">LINKEDIN</Badge>
                <span className="text-[13px] text-[#94a3b8]">
                  {resultContent.length} / {LINKEDIN_MAX_CHARS} caracteres
                </span>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check size={15} aria-hidden="true" />
                ) : (
                  <Copy size={15} aria-hidden="true" />
                )}
                <span>{copied ? "Copiado!" : "Copiar texto"}</span>
              </Button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="step3-title"
                className="text-[14px] font-medium text-[#f8fafc]"
              >
                Título de referência
              </label>
              <Input
                id="step3-title"
                value={resultTitle}
                onChange={(event) => setResultTitle(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="step3-content"
                className="text-[14px] font-medium text-[#f8fafc]"
              >
                Publicação gerada (editável)
              </label>
              <Textarea
                id="step3-content"
                rows={12}
                value={resultContent}
                onChange={(event) => setResultContent(event.target.value)}
              />
            </div>

            {resultAnalysis ? (
              <div className="rounded-[6px] border border-[#121b2c] bg-[#020817] p-4 flex flex-col gap-2">
                <p className="text-[12px] uppercase tracking-wider text-[#94a3b8]">
                  Resumo da análise ({resultAnalysis.tone})
                </p>
                <p className="text-[14px] font-medium text-[#f8fafc]">
                  {resultAnalysis.mainSubject}
                </p>
                <ul className="list-disc pl-4 text-[13px] text-[#94a3b8] space-y-1">
                  {resultAnalysis.centralIdeas.slice(0, 3).map((idea) => (
                    <li key={idea}>{idea}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#121b2c] pt-4">
              <Button type="button" variant="secondary" onClick={handleReset}>
                Nova ideia
              </Button>

              <div className="flex flex-wrap items-center gap-2">
                {savedSourceId ? (
                  <Link
                    href={`/editor/${savedSourceId}`}
                    className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-4 text-[14px] font-medium text-[#020817] transition-colors duration-150 hover:bg-[#e2e8f0]"
                  >
                    Abrir no Editor completo
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#1e293b] bg-[#111a29] px-4 text-[14px] font-medium text-[#f8fafc] transition-colors duration-150 hover:border-[#2d3b55] hover:bg-[#192438]"
                    >
                      Entrar
                    </Link>
                    <Link
                      href="/register"
                      className="inline-flex h-10 items-center justify-center rounded-[6px] border border-[#f8fafc] bg-[#f8fafc] px-4 text-[14px] font-medium text-[#020817] transition-colors duration-150 hover:bg-[#e2e8f0]"
                    >
                      Criar conta para salvar e refinar
                    </Link>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </section>
  );
}
