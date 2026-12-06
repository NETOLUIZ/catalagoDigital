"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, ShoppingBag } from "lucide-react";
import { cn } from "cn";
import { updateBrand } from "@/lib/api/super";
import { useAuthStore } from "@/lib/store/auth-store";
import {
  DEFAULT_BRAND,
  FONTS,
  PRESETS,
  SWATCHES,
  brandChecks,
  brandTokens,
  isHex,
  luminance,
  type FontKey,
} from "@/lib/brand";
import { Button, Section, errorMessage } from "@/components/admin/ui";
import type { SuperStoreDetail } from "@/lib/api/types";

type Slot = "color60" | "color30" | "color10";

const SLOTS: { key: Slot; pct: string; title: string; where: string }[] = [
  { key: "color60", pct: "60%", title: "Base", where: "Fundo da vitrine e dos cards" },
  { key: "color30", pct: "30%", title: "Estrutura", where: "Cabeçalho, títulos, botões e rodapé" },
  { key: "color10", pct: "10%", title: "Destaque", where: "Etiquetas, promoções e preço promocional" },
];

const LEVEL_TEXT = {
  ok: "Boa leitura",
  "large-only": "Só para textos grandes",
  fail: "Difícil de ler",
} as const;

interface Draft {
  color60: string;
  color30: string;
  color10: string;
  fontKey: FontKey;
}

export function BrandEditor({ store }: { store: SuperStoreDetail }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const initial: Draft = {
    color60: store.brand?.color60 ?? DEFAULT_BRAND.color60,
    color30: store.brand?.color30 ?? DEFAULT_BRAND.color30,
    color10: store.brand?.color10 ?? DEFAULT_BRAND.color10,
    fontKey: store.brand?.fontKey ?? "archivo",
  };
  const [draft, setDraft] = useState<Draft>(initial);
  const [slot, setSlot] = useState<Slot>("color60");
  const [hexInput, setHexInput] = useState(initial.color60);

  const save = useMutation({
    mutationFn: () => updateBrand(token, store.id, { theme: "URBAN", ...draft }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-store", store.id] });
      queryClient.invalidateQueries({ queryKey: ["super-stores"] });
    },
  });

  const checks = brandChecks(draft);
  const blocked = checks.some((c) => c.level === "fail");
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || store.theme !== "URBAN";

  function pickSlot(next: Slot) {
    setSlot(next);
    setHexInput(draft[next]);
  }

  function setColor(hex: string) {
    setDraft((d) => ({ ...d, [slot]: hex.toLowerCase() }));
    setHexInput(hex.toLowerCase());
    save.reset();
  }

  function apply(next: Draft) {
    setDraft(next);
    setHexInput(next[slot]);
    save.reset();
  }

  return (
    <Section
      title="Identidade visual"
      hint="Regra 60/30/10: escolha a cor de cada papel e combine pelo leque. A prévia mostra onde cada cor entra na vitrine."
    >
      {store.theme !== "URBAN" && (
        <p className="rounded-[2px] bg-sand p-2 text-sm">
          Esta loja usa o visual antigo ({store.theme}). Ao salvar, ela passa para o visual editorial com estas cores.
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_minmax(0,300px)]">
        <div className="flex flex-col gap-5">
          {/* 1. Qual cor estou editando */}
          <fieldset>
            <legend className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
              1. Escolha o papel
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {SLOTS.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => pickSlot(s.key)}
                  aria-pressed={slot === s.key}
                  className={cn(
                    "flex items-start gap-3 rounded-[4px] border-2 bg-cream p-3 text-left",
                    slot === s.key ? "border-espresso" : "border-line hover:border-warm"
                  )}
                >
                  <span
                    className="h-10 w-10 shrink-0 rounded-[2px] border border-black/15"
                    style={{ backgroundColor: draft[s.key] }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span className="block font-urban-mono text-xs font-bold">
                      {s.pct} · {s.title}
                    </span>
                    <span className="block text-xs leading-snug text-store-muted">{s.where}</span>
                    <span className="block font-urban-mono text-[11px] uppercase">{draft[s.key]}</span>
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          {/* 2. Leque de cores */}
          <div>
            <p className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
              2. Escolha a cor ({SLOTS.find((s) => s.key === slot)!.pct})
            </p>
            <div className="mt-2 flex flex-col gap-3">
              {SWATCHES.map((group) => (
                <div key={group.group}>
                  <p className="mb-1 text-xs font-semibold">{group.group}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {group.colors.map((c) => {
                      const selected = draft[slot] === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setColor(c.hex)}
                          title={`${c.name} ${c.hex}`}
                          aria-label={`${c.name} ${c.hex}`}
                          aria-pressed={selected}
                          className={cn(
                            "flex h-11 w-11 items-center justify-center rounded-[2px] border border-black/15",
                            selected && "outline-2 outline-offset-2 outline-espresso"
                          )}
                          style={{ backgroundColor: c.hex }}
                        >
                          {selected && (
                            <Check
                              className="h-4 w-4"
                              style={{ color: luminance(c.hex) > 0.4 ? "#000" : "#fff" }}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex min-h-11 items-center gap-2 text-xs font-semibold">
                  Outra cor
                  <input
                    type="color"
                    value={draft[slot]}
                    onChange={(e) => setColor(e.target.value)}
                    className="h-11 w-14 cursor-pointer rounded-[2px] border border-line bg-cream"
                  />
                </label>
                <input
                  aria-label="Código da cor (hex)"
                  value={hexInput}
                  onChange={(e) => {
                    const v = e.target.value.trim();
                    setHexInput(v);
                    const full = v.startsWith("#") ? v : `#${v}`;
                    if (isHex(full)) setColor(full);
                  }}
                  maxLength={7}
                  className="min-h-11 w-28 rounded-[2px] border border-line bg-cream px-2 font-urban-mono text-sm uppercase"
                />
              </div>
            </div>
          </div>

          {/* Combinações prontas */}
          <div>
            <p className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
              Combinações prontas
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => apply({ color60: p.color60, color30: p.color30, color10: p.color10, fontKey: p.fontKey })}
                  className="flex min-h-11 items-center gap-2 rounded-[2px] border border-line bg-cream px-2 text-xs font-semibold hover:border-espresso"
                >
                  <span className="flex overflow-hidden rounded-[2px] border border-black/15" aria-hidden="true">
                    <span className="h-5 w-6" style={{ backgroundColor: p.color60 }} />
                    <span className="h-5 w-3" style={{ backgroundColor: p.color30 }} />
                    <span className="h-5 w-1.5" style={{ backgroundColor: p.color10 }} />
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Fonte */}
          <fieldset>
            <legend className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
              3. Fonte dos títulos
            </legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {FONTS.map((f) => (
                <label
                  key={f.key}
                  className={cn(
                    "flex min-h-11 cursor-pointer flex-col rounded-[4px] border-2 bg-cream p-3",
                    draft.fontKey === f.key ? "border-espresso" : "border-line hover:border-warm"
                  )}
                >
                  <input
                    type="radio"
                    name="brand-font"
                    value={f.key}
                    checked={draft.fontKey === f.key}
                    onChange={() => apply({ ...draft, fontKey: f.key })}
                    className="sr-only"
                  />
                  <span className="text-2xl leading-tight" style={{ fontFamily: `var(${f.cssVar})` }}>
                    {store.name}
                  </span>
                  <span className="mt-1 text-xs font-semibold">{f.label}</span>
                  <span className="text-xs text-store-muted">{f.mood}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        {/* Prévia */}
        <div className="flex flex-col gap-3 xl:sticky xl:top-4 xl:self-start">
          <p className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">Prévia</p>
          <BrandPreview draft={draft} storeName={store.name} />

          <ul className="flex flex-col gap-1.5" aria-label="Contraste">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-xs">
                <span
                  className={cn(
                    "shrink-0 px-1.5 py-0.5 font-urban-mono font-bold",
                    c.level === "ok" ? "bg-espresso text-cream" : c.level === "fail" ? "bg-terracota text-cream" : "bg-line"
                  )}
                >
                  {c.ratio.toFixed(1)}:1
                </span>
                <span>
                  {c.label} — <strong>{LEVEL_TEXT[c.level]}</strong>
                </span>
              </li>
            ))}
          </ul>
          {blocked && (
            <p role="alert" className="text-xs font-semibold text-terracota">
              Alguma cor quase some sobre o fundo. Escolha um tom mais contrastante para salvar.
            </p>
          )}

          {save.error && (
            <p role="alert" className="text-sm font-semibold text-terracota">
              {errorMessage(save.error)}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => save.mutate()} loading={save.isPending} disabled={blocked || !dirty}>
              Salvar identidade
            </Button>
            <Button
              variant="ghost"
              onClick={() => apply({ ...DEFAULT_BRAND, fontKey: "archivo" })}
              className="px-2 text-xs"
            >
              Padrão
            </Button>
          </div>
          {save.isSuccess && !dirty && (
            <p role="status" className="text-sm font-semibold">
              Salvo. A vitrine já usa as novas cores.
            </p>
          )}
        </div>
      </div>
    </Section>
  );
}

/** Mini vitrine com as variáveis do rascunho aplicadas. */
function BrandPreview({ draft, storeName }: { draft: Draft; storeName: string }) {
  return (
    <div
      data-theme="urban"
      style={brandTokens(draft) as React.CSSProperties}
      className="overflow-hidden rounded-[4px] border border-line bg-cream font-urban-body text-charcoal"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between bg-espresso px-3 py-2 text-cream">
        <span className="truncate font-urban-display text-sm uppercase">{storeName}</span>
        <ShoppingBag className="h-4 w-4 shrink-0" />
      </div>
      <div className="px-3 pt-3">
        <p className="font-urban-mono text-[9px] uppercase tracking-[0.2em] text-terracota">SS26 · Drop 03</p>
        <p className="font-urban-display text-xl uppercase leading-none text-espresso">Latest drop</p>
      </div>
      <div className="grid grid-cols-2 gap-2 p-3">
        {[0, 1].map((i) => (
          <div key={i}>
            <div className="relative aspect-[3/4] bg-sand">
              <span
                className={cn(
                  "absolute left-1 top-1 px-1 font-urban-mono text-[8px] font-bold uppercase",
                  i === 0 ? "bg-terracota text-cream" : "bg-espresso text-cream"
                )}
              >
                {i === 0 ? "-20%" : "Novo"}
              </span>
            </div>
            <p className="mt-1 truncate text-[10px] font-semibold">Camiseta oversized</p>
            <p className="font-urban-mono text-[10px]">
              {i === 0 ? (
                <>
                  <span className="text-store-muted line-through">R$ 149</span>{" "}
                  <span className="font-bold text-terracota">R$ 119</span>
                </>
              ) : (
                <span className="font-bold">R$ 139</span>
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="px-3 pb-3">
        <span className="flex min-h-8 items-center justify-center bg-espresso text-[10px] font-bold uppercase tracking-[0.1em] text-cream">
          Comprar pelo WhatsApp
        </span>
      </div>
      <div className="border-t border-line px-3 py-2 text-[9px] text-store-muted">© {storeName}</div>
    </div>
  );
}
