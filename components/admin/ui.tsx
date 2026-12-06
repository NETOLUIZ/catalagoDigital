"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { cn } from "cn";
import { resolveImageUrl } from "@/lib/api/env";
import { uploadFile } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/http";
import { useAuthStore } from "@/lib/store/auth-store";

export const inputClass =
  "min-h-11 w-full rounded-[2px] border border-line bg-cream px-3 py-2 font-urban-body text-base text-charcoal placeholder:text-store-muted focus:border-espresso focus:outline-none disabled:opacity-60";

export function PageHeader({ title, meta, action }: { title: string; meta?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-espresso pb-3">
      <div>
        {meta && (
          <p className="font-urban-mono text-[11px] uppercase tracking-[0.2em] text-terracota">{meta}</p>
        )}
        <h1 className="font-urban-display text-[length:var(--text-section)] uppercase leading-none text-espresso">
          {title}
        </h1>
      </div>
      {action}
    </div>
  );
}

export function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-[4px] border border-line bg-sand/40 p-4 sm:p-5">
      <h2 className="font-urban-display text-base uppercase text-espresso">{title}</h2>
      {hint && <p className="mt-1 text-sm text-store-muted">{hint}</p>}
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string | null;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
        {label}
      </label>
      {children(id)}
      {hint && !error && <p className="text-xs text-store-muted">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs font-semibold text-terracota">
          {error}
        </p>
      )}
    </div>
  );
}

export function Button({
  variant = "primary",
  loading,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
  loading?: boolean;
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || loading}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-[2px] px-4 font-urban-body text-sm font-bold uppercase tracking-[0.1em] transition-[transform,background-color,color] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-espresso text-cream hover:bg-charcoal",
        variant === "secondary" && "border border-espresso text-espresso hover:bg-sand",
        variant === "danger" && "border border-terracota text-terracota hover:bg-terracota hover:text-cream",
        variant === "ghost" && "text-espresso hover:bg-sand",
        className
      )}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold text-charcoal">{label}</span>
        {hint && <span className="block text-xs text-store-muted">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-espresso",
          checked ? "bg-espresso" : "bg-line"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-cream transition-transform",
            checked ? "translate-x-5.5" : "translate-x-0.5"
          )}
        />
      </span>
    </label>
  );
}

/** Mensagem legível de qualquer erro da API. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Algo deu errado. Tente de novo.";
}

/**
 * Envia uma imagem e devolve a URL salva. `aspect` só afeta a prévia.
 * `checkered` mostra fundo quadriculado (útil para PNG transparente).
 */
export function ImageUpload({
  value,
  onChange,
  label,
  aspect = "aspect-[3/4]",
  checkered = false,
  accept = "image/jpeg,image/png,image/webp",
  validate,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  label: string;
  aspect?: string;
  checkered?: boolean;
  accept?: string;
  /** Checa o arquivo antes de enviar; devolve a mensagem de erro ou null. */
  validate?: (file: File) => Promise<string | null>;
}) {
  const token = useAuthStore((s) => s.token);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const preview = resolveImageUrl(value);

  async function handleFile(file: File | undefined) {
    if (!file || !token) return;
    if (file.size > 8 * 1024 * 1024) {
      setError("Imagem maior que 8 MB");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const problem = validate ? await validate(file) : null;
      if (problem) {
        setError(problem);
        return;
      }
      const { url } = await uploadFile(token, file);
      onChange(url);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <span className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">{label}</span>
      <div
        className={cn(
          "relative w-full max-w-[220px] overflow-hidden rounded-[4px] border border-dashed border-warm",
          aspect,
          checkered
            ? "bg-[conic-gradient(#dad3c5_25%,#f5f2e8_0_50%,#dad3c5_0_75%,#f5f2e8_0)] bg-[length:16px_16px]"
            : "bg-sand"
        )}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className={cn("h-full w-full", checkered ? "object-contain" : "object-cover")} />
            <button
              type="button"
              onClick={() => onChange(null)}
              aria-label={`Remover ${label.toLowerCase()}`}
              className="absolute right-1 top-1 flex h-9 w-9 items-center justify-center rounded-[2px] bg-cream/90 text-espresso hover:bg-cream"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center text-sm text-store-muted hover:text-espresso"
          >
            {busy ? (
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-6 w-6" aria-hidden="true" />
            )}
            {busy ? "Enviando…" : "Enviar foto"}
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
      </div>
      {preview && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="min-h-11 self-start text-xs font-bold uppercase tracking-wider text-espresso underline underline-offset-4"
        >
          {busy ? "Enviando…" : "Trocar foto"}
        </button>
      )}
      {error && (
        <p role="alert" className="text-xs font-semibold text-terracota">
          {error}
        </p>
      )}
    </div>
  );
}
