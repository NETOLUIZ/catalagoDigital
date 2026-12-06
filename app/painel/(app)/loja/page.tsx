"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { getStore, updateStore } from "@/lib/api/admin";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, ImageUpload, PageHeader, Section, errorMessage, inputClass } from "@/components/admin/ui";
import type { Store, StoreInput } from "@/lib/api/types";

export default function LojaPage() {
  const token = useAuthStore((s) => s.token)!;
  const store = useQuery({ queryKey: ["admin-store", token], queryFn: () => getStore(token) });

  return (
    <>
      <PageHeader meta="Configurações" title="Dados da loja" />
      {store.isPending && <p className="text-store-muted">Carregando…</p>}
      {store.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(store.error)}
        </p>
      )}
      {store.data && <StoreForm key={store.data.id} store={store.data} />}
    </>
  );
}

function StoreForm({ store }: { store: Store }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StoreInput>({
    name: store.name,
    tagline: store.tagline,
    whatsapp: store.whatsapp,
    instagram: store.instagram ?? null,
    address: store.address ?? null,
    businessInfo: store.businessInfo ?? null,
    logoUrl: store.logoUrl ?? null,
  });
  const [whatsError, setWhatsError] = useState<string | null>(null);
  const set = <K extends keyof StoreInput>(key: K, value: StoreInput[K]) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: (input: StoreInput) => updateStore(token, input),
    onSuccess: (updated) => queryClient.setQueryData(["admin-store", token], updated),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const digits = (form.whatsapp ?? "").replace(/\D/g, "");
    if (digits && (digits.length < 12 || digits.length > 13)) {
      setWhatsError("Use DDI + DDD + número, ex.: 55 85 99999-9999");
      return;
    }
    setWhatsError(null);
    save.mutate({ ...form, whatsapp: digits || null });
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-5">
      <Section title="Identidade">
        <Field label="Nome da loja">
          {(id) => (
            <input id={id} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={80} className={inputClass} />
          )}
        </Field>
        <Field label="Frase de apresentação" hint="Aparece no topo e no rodapé.">
          {(id) => (
            <input id={id} value={form.tagline} onChange={(e) => set("tagline", e.target.value)} maxLength={200} className={inputClass} />
          )}
        </Field>
        <ImageUpload label="Logo (opcional)" value={form.logoUrl ?? null} onChange={(url) => set("logoUrl", url)} aspect="aspect-square" checkered />
      </Section>

      <Section title="Contato" hint="Os pedidos da vitrine chegam neste WhatsApp.">
        <Field label="WhatsApp para pedidos" hint="Com DDI e DDD. Ex.: 55 85 99999-9999" error={whatsError}>
          {(id) => (
            <input
              id={id}
              type="tel"
              inputMode="tel"
              value={form.whatsapp ?? ""}
              onChange={(e) => set("whatsapp", e.target.value)}
              className={cn(inputClass, "font-urban-mono")}
            />
          )}
        </Field>
        <Field label="Instagram (opcional)" hint="Só o usuário, sem @.">
          {(id) => (
            <input
              id={id}
              value={form.instagram ?? ""}
              onChange={(e) => set("instagram", e.target.value)}
              maxLength={60}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Endereço (opcional)">
          {(id) => (
            <input id={id} value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} maxLength={300} className={inputClass} />
          )}
        </Field>
        <Field label="Informações comerciais (opcional)" hint="Horário de atendimento, CNPJ, formas de entrega…">
          {(id) => (
            <textarea
              id={id}
              rows={3}
              value={form.businessInfo ?? ""}
              onChange={(e) => set("businessInfo", e.target.value)}
              maxLength={500}
              className={cn(inputClass, "resize-y")}
            />
          )}
        </Field>
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={save.isPending}>
          Salvar
        </Button>
        {save.isSuccess && !save.isPending && (
          <p role="status" className="text-sm font-semibold text-espresso">
            Salvo. A vitrine já mostra os dados novos.
          </p>
        )}
        {save.error && (
          <p role="alert" className="text-sm font-semibold text-terracota">
            {errorMessage(save.error)}
          </p>
        )}
      </div>
    </form>
  );
}
