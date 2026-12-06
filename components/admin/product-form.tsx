"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Sparkles, Trash2, Wand2, X } from "lucide-react";
import { cn } from "cn";
import { createProduct, deleteProduct, generateAiMask, updateProduct } from "@/lib/api/admin";
import { resolveImageUrl } from "@/lib/api/env";
import { useAuthStore } from "@/lib/store/auth-store";
import { TintedImage } from "@/components/store/tinted-image";
import type { Product, ProductColor, ProductInput, ProductKind, StockEntry, UnavailableVariant } from "@/lib/api/types";
import { Button, Field, ImageUpload, Section, Toggle, errorMessage, inputClass } from "./ui";

const SIZE_PRESETS: Record<string, string[]> = {
  Roupas: ["PP", "P", "M", "G", "GG", "XG"],
  Numeração: ["34", "36", "38", "40", "42", "44", "46", "48"],
  Calçados: ["35", "36", "37", "38", "39", "40", "41", "42", "43", "44"],
  Único: ["Único"],
};

const QUICK_COLORS = [
  { name: "Branco", hex: "#ffffff" },
  { name: "Preto", hex: "#171714" },
  { name: "Creme", hex: "#f5f2e8" },
  { name: "Areia", hex: "#dad3c5" },
  { name: "Cinza", hex: "#82796d" },
  { name: "Marrom", hex: "#39271e" },
  { name: "Terracota", hex: "#b74428" },
  { name: "Oliva", hex: "#5b5a3c" },
  { name: "Azul Marinho", hex: "#1f2a44" },
  { name: "Vermelho", hex: "#b3261e" },
];

const KINDS: { value: ProductKind; label: string }[] = [
  { value: "SHIRT", label: "Parte de cima (camiseta, camisa, blusa)" },
  { value: "PANTS", label: "Parte de baixo (calça, bermuda, saia)" },
  { value: "CAP", label: "Acessório (boné, bolsa)" },
  { value: "GENERIC", label: "Outro" },
];

/** Aceita "1.299,90", "129,9", "129.90", "R$ 99". */
function parseMoney(text: string): number | null {
  const clean = text.replace(/[^\d.,]/g, "");
  if (!clean) return null;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean;
  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

const moneyText = (value: number | null | undefined) =>
  value == null ? "" : value.toFixed(2).replace(".", ",");

interface FormState {
  name: string;
  description: string;
  category: string;
  kind: ProductKind;
  price: string;
  promoPrice: string;
  imageUrl: string | null;
  images: string[];
  maskUrl: string | null;
  sizes: string[];
  colors: ProductColor[];
  unavailableVariants: UnavailableVariant[];
  trackStock: boolean;
  stock: StockEntry[];
  featured: boolean;
  isNew: boolean;
  available: boolean;
  active: boolean;
}

function initialState(product?: Product): FormState {
  return {
    name: product?.name ?? "",
    description: product?.description ?? "",
    category: product?.category ?? "",
    kind: product?.kind ?? "SHIRT",
    price: moneyText(product?.price),
    promoPrice: moneyText(product?.promoPrice),
    imageUrl: product?.imageUrl ?? null,
    images: product?.images ?? [],
    maskUrl: product?.maskUrl ?? null,
    sizes: product?.sizes ?? [],
    colors: product?.colors ?? [],
    unavailableVariants: product?.unavailableVariants ?? [],
    trackStock: product?.trackStock ?? false,
    stock: product?.stock ?? [],
    featured: product?.featured ?? false,
    isNew: product?.isNew ?? true,
    available: product?.available ?? true,
    active: product?.active ?? true,
  };
}

type Errors = Partial<Record<"name" | "category" | "price" | "promoPrice" | "colors" | "form", string>>;

function validate(form: FormState): { errors: Errors; input?: ProductInput } {
  const errors: Errors = {};
  const price = parseMoney(form.price);
  const promo = form.promoPrice.trim() ? parseMoney(form.promoPrice) : null;

  if (form.name.trim().length < 2) errors.name = "Informe o nome da peça";
  if (!form.category.trim()) errors.category = "Informe a categoria";
  if (price == null || price <= 0) errors.price = "Informe um preço válido";
  if (form.promoPrice.trim() && (promo == null || (price != null && promo >= price))) {
    errors.promoPrice = "O promocional precisa ser menor que o preço";
  }
  const names = form.colors.map((c) => c.name.trim().toLowerCase());
  if (names.some((n) => !n)) errors.colors = "Dê um nome para cada cor";
  else if (new Set(names).size !== names.length) errors.colors = "Há cores com o mesmo nome";

  if (Object.keys(errors).length) return { errors };
  return {
    errors,
    input: {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      kind: form.kind,
      price: price!,
      promoPrice: promo,
      imageUrl: form.imageUrl,
      images: form.images,
      maskUrl: form.maskUrl,
      sizes: form.sizes,
      colors: form.colors.map((c) => ({ ...c, name: c.name.trim() })),
      unavailableVariants: form.unavailableVariants,
      trackStock: form.trackStock,
      stock: form.stock,
      featured: form.featured,
      isNew: form.isNew,
      available: form.available,
      active: form.active,
    },
  };
}

export function ProductForm({ product, categories }: { product?: Product; categories: string[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token)!;
  const [form, setForm] = useState<FormState>(() => initialState(product));
  const [errors, setErrors] = useState<Errors>({});
  const [customSize, setCustomSize] = useState("");
  const [previewColor, setPreviewColor] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: (input: ProductInput) =>
      product ? updateProduct(token, product.id, input) : createProduct(token, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-product"] });
      router.push("/painel/produtos");
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteProduct(token, product!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["admin-product"] });
      router.push("/painel/produtos");
    },
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const { errors, input } = validate(form);
    setErrors(errors);
    if (!input) {
      document.querySelector('[role="alert"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    save.mutate(input);
  }

  // ---- Tamanhos ----
  function toggleSize(size: string) {
    set("sizes", form.sizes.includes(size) ? form.sizes.filter((s) => s !== size) : [...form.sizes, size]);
  }
  function addCustomSize() {
    const value = customSize.trim().toUpperCase();
    if (value && !form.sizes.includes(value)) set("sizes", [...form.sizes, value]);
    setCustomSize("");
  }

  // ---- Cores ----
  function addColor(color?: { name: string; hex: string }) {
    if (color && form.colors.some((c) => c.name.toLowerCase() === color.name.toLowerCase())) return;
    set("colors", [...form.colors, { name: color?.name ?? "", hex: color?.hex ?? "#171714", imageUrl: null }]);
  }
  function updateColor(index: number, patch: Partial<ProductColor>) {
    const old = form.colors[index];
    const colors = form.colors.map((c, i) => (i === index ? { ...c, ...patch } : c));
    // Renomear a cor mantém as combinações sem estoque e as quantidades ligadas a ela.
    const rename = <T extends { color: string }>(list: T[]) =>
      patch.name !== undefined ? list.map((v) => (v.color === old.name ? { ...v, color: patch.name! } : v)) : list;
    setForm((f) => ({ ...f, colors, unavailableVariants: rename(f.unavailableVariants), stock: rename(f.stock) }));
  }
  function removeColor(index: number) {
    const name = form.colors[index].name;
    setForm((f) => ({
      ...f,
      colors: f.colors.filter((_, i) => i !== index),
      unavailableVariants: f.unavailableVariants.filter((v) => v.color !== name),
    }));
  }

  // ---- Estoque por combinação ----
  const isOff = (color: string, size: string) =>
    form.unavailableVariants.some((v) => v.color === color && v.size === size);
  function toggleVariant(color: string, size: string) {
    set(
      "unavailableVariants",
      isOff(color, size)
        ? form.unavailableVariants.filter((v) => !(v.color === color && v.size === size))
        : [...form.unavailableVariants, { color, size }]
    );
  }

  // ---- Quantidade por combinação ----
  // Sem cores (ou sem tamanhos), a linha (ou coluna) única usa "" como chave.
  const stockColors = form.colors.filter((c) => c.name.trim()).map((c) => c.name);
  const stockRows = stockColors.length ? stockColors : [""];
  const stockCols = form.sizes.length ? form.sizes : [""];
  const qtyOf = (color: string, size: string) =>
    form.stock.find((s) => s.color === color && s.size === size)?.qty ?? 0;
  const stockTotal = stockRows.reduce((sum, c) => sum + stockCols.reduce((t, s) => t + qtyOf(c, s), 0), 0);
  function setQty(color: string, size: string, value: string) {
    const qty = Math.min(99_999, Math.max(0, Math.floor(Number(value) || 0)));
    set("stock", [...form.stock.filter((s) => !(s.color === color && s.size === size)), { color, size, qty }]);
  }

  const mainImage = resolveImageUrl(form.imageUrl);
  // A IA só trabalha com fotos enviadas pelo painel (ficam no nosso servidor).
  const canUseAi = Boolean(form.imageUrl?.startsWith("/uploads/"));
  const aiMask = useMutation({
    mutationFn: () => generateAiMask(token, form.imageUrl!),
    onSuccess: ({ url }) => set("maskUrl", url),
  });
  const maskImage = resolveImageUrl(form.maskUrl);
  const simulatedColors = form.colors.filter((c) => !c.imageUrl);
  const categoryOptions = useMemo(() => Array.from(new Set(categories)).sort(), [categories]);

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-5 pb-28">
      {errors.form && (
        <p role="alert" className="font-semibold text-terracota">
          {errors.form}
        </p>
      )}

      <Section title="Fotos" hint="A foto principal aparece no card da vitrine. Prefira fundo liso e a peça centralizada.">
        <div className="flex flex-wrap gap-4">
          <ImageUpload label="Foto principal" value={form.imageUrl} onChange={(url) => set("imageUrl", url)} />
          {form.images.map((url, i) => (
            <ImageUpload
              key={url}
              label={`Foto extra ${i + 1}`}
              value={url}
              onChange={(next) =>
                set("images", next ? form.images.map((u, j) => (j === i ? next : u)) : form.images.filter((_, j) => j !== i))
              }
            />
          ))}
          {form.images.length < 4 && (
            <ImageUpload
              key={`new-${form.images.length}`}
              label="Adicionar foto extra"
              value={null}
              onChange={(url) => url && set("images", [...form.images, url])}
            />
          )}
        </div>
      </Section>

      <Section title="Informações">
        <Field label="Nome da peça" error={errors.name}>
          {(id) => (
            <input id={id} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} className={inputClass} />
          )}
        </Field>
        <Field label="Descrição" hint="Curta: tecido, modelagem, detalhes.">
          {(id) => (
            <textarea
              id={id}
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={2000}
              className={cn(inputClass, "resize-y")}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Categoria" error={errors.category} hint="Ex.: Camisetas, Calças, Vestidos">
            {(id) => (
              <>
                <input
                  id={id}
                  list="categorias"
                  value={form.category}
                  onChange={(e) => set("category", e.target.value)}
                  maxLength={60}
                  className={inputClass}
                />
                <datalist id="categorias">
                  {categoryOptions.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </>
            )}
          </Field>
          <Field label="Tipo">
            {(id) => (
              <select id={id} value={form.kind} onChange={(e) => set("kind", e.target.value as ProductKind)} className={inputClass}>
                {KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>
      </Section>

      <Section title="Preço">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Preço (R$)" error={errors.price}>
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                placeholder="129,90"
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
          <Field label="Preço promocional (opcional)" error={errors.promoPrice} hint="Deixe vazio se não estiver em promoção.">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                placeholder="99,90"
                value={form.promoPrice}
                onChange={(e) => set("promoPrice", e.target.value)}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
        </div>
      </Section>

      <Section title="Tamanhos" hint="Toque para marcar. Sem tamanhos, o cliente não precisa escolher.">
        {Object.entries(SIZE_PRESETS).map(([group, sizes]) => (
          <div key={group}>
            <p className="mb-2 font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">{group}</p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={form.sizes.includes(s)}
                  onClick={() => toggleSize(s)}
                  className={cn(
                    "min-h-11 min-w-12 rounded-[2px] border px-3 font-urban-mono text-sm font-bold transition-colors",
                    form.sizes.includes(s) ? "border-espresso bg-espresso text-cream" : "border-line bg-cream hover:border-espresso"
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="flex gap-2">
          <label htmlFor="tamanho-custom" className="sr-only">
            Outro tamanho
          </label>
          <input
            id="tamanho-custom"
            value={customSize}
            onChange={(e) => setCustomSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomSize();
              }
            }}
            placeholder="Outro tamanho (ex.: 2XG)"
            maxLength={20}
            className={cn(inputClass, "max-w-56")}
          />
          <Button variant="secondary" onClick={addCustomSize} disabled={!customSize.trim()}>
            Adicionar
          </Button>
        </div>
        {form.sizes.length > 0 && (
          <p className="text-sm">
            <span className="text-store-muted">Selecionados: </span>
            <span className="font-urban-mono font-bold">{form.sizes.join(" · ")}</span>
          </p>
        )}
      </Section>

      <Section
        title="Cores"
        hint="Cada cor pode ter foto própria. Sem foto, ela é simulada a partir da foto principal (veja “Troca de cor sem foto”)."
      >
        <div className="flex flex-wrap gap-2">
          {QUICK_COLORS.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => addColor(c)}
              className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-line bg-cream px-3 text-sm hover:border-espresso"
            >
              <span className="h-4 w-4 rounded-full ring-1 ring-black/15" style={{ backgroundColor: c.hex }} />
              {c.name}
            </button>
          ))}
          <Button variant="secondary" onClick={() => addColor()}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Outra cor
          </Button>
        </div>
        {errors.colors && (
          <p role="alert" className="text-xs font-semibold text-terracota">
            {errors.colors}
          </p>
        )}
        <ul className="flex flex-col gap-3">
          {form.colors.map((color, i) => (
            <li key={i} className="flex flex-wrap items-end gap-3 rounded-[2px] border border-line bg-cream p-3">
              <Field label="Cor">
                {(id) => (
                  <input
                    id={id}
                    type="color"
                    value={color.hex}
                    onChange={(e) => updateColor(i, { hex: e.target.value })}
                    className="h-11 w-14 cursor-pointer rounded-[2px] border border-line bg-cream p-1"
                  />
                )}
              </Field>
              <div className="min-w-40 flex-1">
                <Field label="Nome">
                  {(id) => (
                    <input
                      id={id}
                      value={color.name}
                      onChange={(e) => updateColor(i, { name: e.target.value })}
                      maxLength={40}
                      placeholder="Ex.: Verde Musgo"
                      className={inputClass}
                    />
                  )}
                </Field>
              </div>
              <div className="w-24">
                <ImageUpload
                  label="Foto (opcional)"
                  value={color.imageUrl}
                  onChange={(url) => updateColor(i, { imageUrl: url })}
                />
              </div>
              <button
                type="button"
                onClick={() => removeColor(i)}
                aria-label={`Remover cor ${color.name || i + 1}`}
                className="flex h-11 w-11 items-center justify-center rounded-[2px] text-store-muted hover:text-terracota"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        title="Troca de cor sem foto"
        hint="Tire uma foto só da peça clara (branca ou creme) e cadastre as cores: a vitrine tinge a peça na hora, mantendo sombras e textura."
      >
        <div className="grid gap-5 md:grid-cols-[auto_1fr]">
          <ImageUpload
            label="Recorte da peça (PNG transparente)"
            value={form.maskUrl}
            onChange={(url) => set("maskUrl", url)}
            checkered
            accept="image/png,image/webp"
            validate={checkCutout}
          />
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-col gap-2 rounded-[2px] bg-sand p-3">
              <Button
                variant="secondary"
                onClick={() => aiMask.mutate()}
                loading={aiMask.isPending}
                disabled={!canUseAi}
                className="self-start"
              >
                {!aiMask.isPending && <Sparkles className="h-4 w-4" aria-hidden="true" />}
                {aiMask.isPending ? "Recortando a peça…" : form.maskUrl ? "Gerar de novo com IA" : "Gerar recorte com IA"}
              </Button>
              {aiMask.isPending && (
                <p role="status" className="flex items-center gap-2 text-xs text-store-muted">
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Leva alguns segundos.
                </p>
              )}
              {aiMask.error && (
                <p role="alert" className="text-xs font-semibold text-terracota">
                  {errorMessage(aiMask.error)}
                </p>
              )}
              <p className="flex items-start gap-2 text-xs">
                <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-terracota" aria-hidden="true" />
                <span>
                  {canUseAi
                    ? "A IA recorta a peça da foto principal. Funciona melhor com a peça sozinha (cabide, manequim ou estendida) e de cor clara. Em foto com pessoa, a pele também seria pintada."
                    : "Envie a foto principal acima para gerar o recorte com IA."}{" "}
                  Se preferir, envie seu próprio PNG sem fundo.
                </span>
              </p>
            </div>
            {mainImage && maskImage ? (
              <div className="flex flex-wrap items-start gap-4">
                <TintedImage
                  src={mainImage}
                  maskSrc={maskImage}
                  tint={previewColor}
                  alt="Prévia da troca de cor"
                  className="aspect-[3/4] w-40 rounded-[4px] bg-sand"
                />
                <div>
                  <p className="mb-2 font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
                    Teste: toque numa cor
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewColor(null)}
                      aria-pressed={previewColor === null}
                      className={cn(
                        "min-h-11 rounded-[2px] border px-3 text-xs font-bold uppercase",
                        previewColor === null ? "border-espresso" : "border-line"
                      )}
                    >
                      Original
                    </button>
                    {simulatedColors.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setPreviewColor(c.hex)}
                        aria-pressed={previewColor === c.hex}
                        aria-label={c.name}
                        title={c.name}
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-full ring-2 ring-offset-2 ring-offset-cream",
                          previewColor === c.hex ? "ring-espresso" : "ring-transparent"
                        )}
                      >
                        <span className="h-7 w-7 rounded-full ring-1 ring-black/15" style={{ backgroundColor: c.hex }} />
                      </button>
                    ))}
                  </div>
                  {simulatedColors.length === 0 && (
                    <p className="text-xs text-store-muted">Cadastre cores sem foto própria para testar.</p>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-store-muted">Envie a foto principal e o recorte para ver a prévia.</p>
            )}
          </div>
        </div>
      </Section>

      <Section title="Estoque">
        <Toggle
          checked={form.available}
          onChange={(v) => set("available", v)}
          label="Disponível para venda"
          hint="Desligado, a peça aparece como ESGOTADO na vitrine."
        />
        {form.available && (
          <Toggle
            checked={form.trackStock}
            onChange={(v) => set("trackStock", v)}
            label="Controlar quantidade"
            hint="Informe quantas peças tem de cada cor e tamanho. Zerou, aquela opção fica esgotada. Depois de fechar a venda no WhatsApp, diminua aqui."
          />
        )}
        {form.available && form.trackStock && (
          <div>
            <div className="overflow-x-auto">
              <table className="border-collapse text-sm">
                {stockCols[0] !== "" && (
                  <thead>
                    <tr>
                      <th className="p-2 text-left font-urban-mono text-[11px] uppercase text-store-muted">
                        {stockRows[0] !== "" ? "Cor \\ Tam." : "Tamanho"}
                      </th>
                      {stockCols.map((s) => (
                        <th key={s} className="p-2 font-urban-mono text-xs">
                          {s}
                        </th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {stockRows.map((c) => (
                    <tr key={c} className="border-t border-line">
                      <th scope="row" className="whitespace-nowrap p-2 text-left font-semibold">
                        {c ? (
                          <>
                            <span
                              className="mr-2 inline-block h-3 w-3 rounded-full align-middle ring-1 ring-black/15"
                              style={{ backgroundColor: form.colors.find((x) => x.name === c)?.hex }}
                            />
                            {c}
                          </>
                        ) : (
                          "Quantidade"
                        )}
                      </th>
                      {stockCols.map((s) => {
                        const qty = qtyOf(c, s);
                        return (
                          <td key={s} className="p-1 text-center">
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={99999}
                              step={1}
                              value={qty || ""}
                              placeholder="0"
                              onChange={(e) => setQty(c, s, e.target.value)}
                              aria-label={`Quantidade ${[c, s].filter(Boolean).join(" ") || "em estoque"}`}
                              className={cn(
                                "h-11 w-16 rounded-[2px] border bg-transparent text-center font-urban-mono text-base",
                                qty > 0 ? "border-espresso" : "border-line text-store-muted"
                              )}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-sm">
              Total: <strong>{stockTotal}</strong> {stockTotal === 1 ? "peça" : "peças"}
              {stockTotal === 0 && <span className="text-store-muted"> · aparece como ESGOTADO na vitrine</span>}
            </p>
          </div>
        )}
        {form.available && !form.trackStock && form.colors.length > 0 && form.sizes.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-store-muted">Desmarque as combinações que acabaram:</p>
            <div className="overflow-x-auto">
              <table className="border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="p-2 text-left font-urban-mono text-[11px] uppercase text-store-muted">Cor \ Tam.</th>
                    {form.sizes.map((s) => (
                      <th key={s} className="p-2 font-urban-mono text-xs">
                        {s}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {form.colors
                    .filter((c) => c.name.trim())
                    .map((c) => (
                      <tr key={c.name} className="border-t border-line">
                        <th scope="row" className="whitespace-nowrap p-2 text-left font-semibold">
                          <span className="mr-2 inline-block h-3 w-3 rounded-full align-middle ring-1 ring-black/15" style={{ backgroundColor: c.hex }} />
                          {c.name}
                        </th>
                        {form.sizes.map((s) => (
                          <td key={s} className="p-0 text-center">
                            <label className="flex h-11 w-11 cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                checked={!isOff(c.name, s)}
                                onChange={() => toggleVariant(c.name, s)}
                                aria-label={`${c.name} ${s} disponível`}
                                className="h-5 w-5 accent-espresso"
                              />
                            </label>
                          </td>
                        ))}
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Section>

      <Section title="Vitrine">
        <Toggle checked={form.active} onChange={(v) => set("active", v)} label="Mostrar na vitrine" />
        <Toggle checked={form.isNew} onChange={(v) => set("isNew", v)} label="Etiqueta NEW DROP" hint="Destaca como lançamento." />
        <Toggle checked={form.featured} onChange={(v) => set("featured", v)} label="Destaque" hint="Aparece primeiro na vitrine." />
      </Section>

      {product && (
        <Section title="Excluir produto">
          {confirmDelete ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm">
                Excluir <strong>{product.name}</strong> de vez? Isso não pode ser desfeito. Para só esconder, desligue
                “Mostrar na vitrine”.
              </p>
              <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()}>
                Sim, excluir
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Cancelar
              </Button>
            </div>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)} className="self-start">
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir produto
            </Button>
          )}
          {remove.error && (
            <p role="alert" className="text-sm font-semibold text-terracota">
              {errorMessage(remove.error)}
            </p>
          )}
        </Section>
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-cream/95 backdrop-blur-sm"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3">
          {save.error && (
            <p role="alert" className="mr-auto text-sm font-semibold text-terracota">
              {errorMessage(save.error)}
            </p>
          )}
          <Button variant="ghost" onClick={() => router.push("/painel/produtos")}>
            <X className="h-4 w-4" aria-hidden="true" /> Cancelar
          </Button>
          <Button type="submit" loading={save.isPending}>
            {product ? "Salvar alterações" : "Cadastrar produto"}
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * O recorte só funciona se o fundo for transparente: onde ele é opaco, a cor é aplicada.
 * Uma foto comum (JPG, ou a própria foto do produto) pintaria a imagem inteira.
 */
async function checkCutout(file: File): Promise<string | null> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 200 / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scale));
    const h = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const data = ctx.getImageData(0, 0, w, h).data;
    let transparent = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparent++;
    const ratio = transparent / (w * h);
    if (ratio < 0.05)
      return "Essa imagem não tem fundo transparente — a cor pintaria a foto inteira. Envie o recorte (PNG sem fundo), não a foto do produto.";
    if (ratio > 0.97) return "O recorte está quase todo transparente: a peça não aparece nele.";
    return null;
  } catch {
    return "Não foi possível ler a imagem. Envie um PNG.";
  }
}
