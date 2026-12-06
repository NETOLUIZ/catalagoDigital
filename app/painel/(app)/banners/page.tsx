"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { cn } from "cn";
import { createBanner, deleteBanner, listBanners, reorderBanners, updateBanner } from "@/lib/api/admin";
import { resolveImageUrl } from "@/lib/api/env";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, ImageUpload, PageHeader, Section, Toggle, errorMessage, inputClass } from "@/components/admin/ui";
import type { Banner, BannerInput, BannerPlacement } from "@/lib/api/types";

const GROUPS: { placement: BannerPlacement; title: string; hint: string }[] = [
  { placement: "HERO", title: "Carrossel do topo", hint: "Novidades, lançamentos e promoções. Foto horizontal." },
  { placement: "EDITORIAL", title: "Seções editoriais", hint: "Faixas grandes entre os produtos (ex.: SUMMER COLLECTION)." },
];

export default function BannersPage() {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const banners = useQuery({ queryKey: ["admin-banners"], queryFn: () => listBanners(token) });
  const [editing, setEditing] = useState<{ id: string | null; placement: BannerPlacement } | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
  const toggle = useMutation({
    mutationFn: (b: Banner) => updateBanner(token, b.id, { ...withoutId(b), active: !b.active }),
    onSuccess: refresh,
  });
  const reorder = useMutation({ mutationFn: (ids: string[]) => reorderBanners(token, ids), onSuccess: refresh });

  function move(list: Banner[], index: number, step: number) {
    const ids = list.map((b) => b.id);
    const target = index + step;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  }

  return (
    <>
      <PageHeader meta="Vitrine" title="Banners" />
      {banners.isPending && <p className="text-store-muted">Carregando…</p>}
      {(banners.error || toggle.error || reorder.error) && (
        <p role="alert" className="mb-4 font-semibold text-terracota">
          {errorMessage(banners.error ?? toggle.error ?? reorder.error)}
        </p>
      )}

      <div className="flex flex-col gap-8">
        {GROUPS.map((group) => {
          const list = (banners.data ?? []).filter((b) => b.placement === group.placement);
          return (
            <Section key={group.placement} title={group.title} hint={group.hint}>
              {list.length === 0 && <p className="text-sm text-store-muted">Nenhum banner aqui ainda.</p>}
              <ul className="flex flex-col gap-3">
                {list.map((b, i) =>
                  editing?.id === b.id ? (
                    <li key={b.id}>
                      <BannerForm banner={b} placement={b.placement} onDone={() => setEditing(null)} />
                    </li>
                  ) : (
                    <li key={b.id} className="flex items-center gap-3 rounded-[2px] border border-line bg-cream p-2">
                      <div className="aspect-[16/9] w-24 shrink-0 overflow-hidden rounded-[2px] bg-sand sm:w-32">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveImageUrl(b.imageUrl) ?? ""}
                          alt=""
                          className={cn("h-full w-full object-cover", !b.active && "opacity-40")}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-urban-display text-sm uppercase text-espresso">{b.title}</p>
                        {b.eyebrow && <p className="truncate font-urban-mono text-[11px] uppercase text-store-muted">{b.eyebrow}</p>}
                        <div className="w-32">
                          <Toggle checked={b.active} onChange={() => toggle.mutate(b)} label={b.active ? "Ativo" : "Desativado"} />
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col sm:flex-row">
                        <button
                          type="button"
                          onClick={() => move(list, i, -1)}
                          disabled={i === 0 || reorder.isPending}
                          aria-label={`Subir ${b.title}`}
                          className="flex h-11 w-11 items-center justify-center text-espresso hover:bg-sand disabled:text-line"
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => move(list, i, 1)}
                          disabled={i === list.length - 1 || reorder.isPending}
                          aria-label={`Descer ${b.title}`}
                          className="flex h-11 w-11 items-center justify-center text-espresso hover:bg-sand disabled:text-line"
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditing({ id: b.id, placement: b.placement })}
                          aria-label={`Editar ${b.title}`}
                          className="flex h-11 w-11 items-center justify-center text-espresso hover:bg-sand"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  )
                )}
              </ul>
              {editing && editing.id === null && editing.placement === group.placement ? (
                <BannerForm placement={group.placement} nextOrder={list.length} onDone={() => setEditing(null)} />
              ) : (
                <Button variant="secondary" className="self-start" onClick={() => setEditing({ id: null, placement: group.placement })}>
                  <Plus className="h-4 w-4" aria-hidden="true" /> Novo banner
                </Button>
              )}
            </Section>
          );
        })}
      </div>
    </>
  );
}

function withoutId(b: Banner): BannerInput {
  return {
    placement: b.placement,
    title: b.title,
    description: b.description,
    eyebrow: b.eyebrow,
    imageUrl: b.imageUrl,
    ctaLabel: b.ctaLabel,
    link: b.link,
    order: b.order,
    active: b.active,
  };
}

function BannerForm({
  banner,
  placement,
  nextOrder = 0,
  onDone,
}: {
  banner?: Banner;
  placement: BannerPlacement;
  nextOrder?: number;
  onDone: () => void;
}) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<BannerInput>(
    banner
      ? withoutId(banner)
      : {
          placement,
          title: "",
          description: null,
          eyebrow: null,
          imageUrl: "",
          ctaLabel: null,
          link: "#catalogo",
          order: nextOrder,
          active: true,
        }
  );
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof BannerInput>(key: K, value: BannerInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const text = (v: string) => (v.trim() ? v : null);

  const done = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-banners"] });
    onDone();
  };
  const save = useMutation({
    mutationFn: (input: BannerInput) => (banner ? updateBanner(token, banner.id, input) : createBanner(token, input)),
    onSuccess: done,
  });
  const remove = useMutation({ mutationFn: () => deleteBanner(token, banner!.id), onSuccess: done });

  function submit() {
    if (!form.imageUrl) return setError("Envie a imagem do banner");
    if (!form.title.trim()) return setError("Informe o título");
    setError(null);
    save.mutate({ ...form, title: form.title.trim() });
  }

  return (
    <div className="flex flex-col gap-4 rounded-[2px] border border-espresso bg-cream p-4">
      <ImageUpload
        label="Imagem"
        value={form.imageUrl || null}
        onChange={(url) => set("imageUrl", url ?? "")}
        aspect={placement === "HERO" ? "aspect-[16/9]" : "aspect-[16/11]"}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Título" hint="Curto e forte. Ex.: NEW RELEASE">
          {(id) => <input id={id} value={form.title} onChange={(e) => set("title", e.target.value)} maxLength={80} className={inputClass} />}
        </Field>
        <Field label="Etiqueta (opcional)" hint="Ex.: SS26 · Drop 03">
          {(id) => (
            <input id={id} value={form.eyebrow ?? ""} onChange={(e) => set("eyebrow", text(e.target.value))} maxLength={40} className={inputClass} />
          )}
        </Field>
      </div>
      <Field label="Texto curto (opcional)">
        {(id) => (
          <textarea
            id={id}
            rows={2}
            value={form.description ?? ""}
            onChange={(e) => set("description", text(e.target.value))}
            maxLength={240}
            className={cn(inputClass, "resize-y")}
          />
        )}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Texto do botão (opcional)" hint="Padrão: Explorar coleção">
          {(id) => (
            <input id={id} value={form.ctaLabel ?? ""} onChange={(e) => set("ctaLabel", text(e.target.value))} maxLength={30} className={inputClass} />
          )}
        </Field>
        <Field label="Link do botão" hint="#catalogo leva aos produtos; ou um endereço https://">
          {(id) => (
            <input id={id} value={form.link ?? ""} onChange={(e) => set("link", text(e.target.value))} maxLength={500} className={inputClass} />
          )}
        </Field>
      </div>
      <Toggle checked={form.active} onChange={(v) => set("active", v)} label="Ativo" />
      {(error || save.error || remove.error) && (
        <p role="alert" className="text-sm font-semibold text-terracota">
          {error ?? errorMessage(save.error ?? remove.error)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={submit} loading={save.isPending}>
          {banner ? "Salvar" : "Criar banner"}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        {banner &&
          (confirmDelete ? (
            <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate()} className="ml-auto">
              Confirmar exclusão
            </Button>
          ) : (
            <Button variant="danger" onClick={() => setConfirmDelete(true)} className="ml-auto">
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Excluir
            </Button>
          ))}
      </div>
    </div>
  );
}
