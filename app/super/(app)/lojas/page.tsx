"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Plus } from "lucide-react";
import { cn } from "cn";
import { createStore, listStores, type CreateStoreInput } from "@/lib/api/super";
import { formatBRL } from "@/lib/catalog";
import { formatDate } from "@/lib/billing";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, PageHeader, Section, errorMessage, inputClass } from "@/components/admin/ui";

/** "Loja da Ana Moda" → "loja-da-ana-moda" */
const RESERVED_SLUGS = ["painel", "super", "api", "uploads", "login", "admin", "_next"];

function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export default function LojasPage() {
  const token = useAuthStore((s) => s.token)!;
  const stores = useQuery({ queryKey: ["super-stores"], queryFn: () => listStores(token) });
  const [creating, setCreating] = useState(false);

  const total = stores.data?.length ?? 0;
  const overdue = stores.data?.filter((s) => (s.overdueCount ?? 0) > 0).length ?? 0;

  return (
    <>
      <PageHeader
        meta={stores.data ? `${total} lojas · ${overdue} com atraso` : undefined}
        title="Lojas"
        action={
          !creating && (
            <Button onClick={() => setCreating(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Nova loja
            </Button>
          )
        }
      />

      {creating && <NewStoreForm onDone={() => setCreating(false)} />}

      {stores.isPending && <p className="text-store-muted">Carregando…</p>}
      {stores.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(stores.error)}
        </p>
      )}
      {stores.data?.length === 0 && !creating && (
        <p className="rounded-[4px] border border-dashed border-warm p-8 text-center text-store-muted">
          Nenhuma loja cadastrada ainda.
        </p>
      )}

      <ul className="flex flex-col divide-y divide-line border-y border-line">
        {stores.data?.map((s) => (
          <li key={s.id}>
            <Link href={`/super/lojas/${s.id}`} className="flex items-center gap-3 py-3 hover:bg-sand/50">
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className={cn("font-semibold", !s.active && "text-store-muted line-through")}>{s.name}</span>
                  {!s.active && (
                    <span className="bg-line px-1.5 py-0.5 font-urban-mono text-[10px] uppercase">Desativada</span>
                  )}
                  {(s.overdueCount ?? 0) > 0 && (
                    <span className="bg-terracota px-1.5 py-0.5 font-urban-mono text-[10px] font-bold uppercase text-cream">
                      {s.overdueCount} em atraso
                    </span>
                  )}
                </p>
                <p className="truncate font-urban-mono text-xs text-store-muted">
                  /{s.slug} · {s.ownerEmail ?? "sem dono"}
                </p>
              </div>
              <div className="hidden text-right sm:block">
                {s.nextInvoice ? (
                  <>
                    <p className="font-urban-mono text-sm font-bold">{formatBRL(s.nextInvoice.amount)}</p>
                    <p className={cn("text-xs", s.nextInvoice.overdue ? "font-bold text-terracota" : "text-store-muted")}>
                      vence {formatDate(s.nextInvoice.dueDate)}
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-store-muted">Sem cobrança em aberto</p>
                )}
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-store-muted" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function NewStoreForm({ onDone }: { onDone: () => void }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateStoreInput>({
    name: "",
    slug: "",
    theme: "URBAN",
    whatsapp: null,
    ownerEmail: "",
    ownerPassword: "",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const set = <K extends keyof CreateStoreInput>(key: K, value: CreateStoreInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const create = useMutation({
    mutationFn: () => createStore(token, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-stores"] });
      onDone();
    },
  });

  // Mostra o que falta em vez de deixar o botão travado sem explicação.
  const [tried, setTried] = useState(false);
  const whatsDigits = (form.whatsapp ?? "").replace(/\D/g, "");
  const errors = {
    name: form.name.trim().length < 2 ? "Digite o nome da loja" : null,
    slug:
      form.slug.length < 3
        ? "Mínimo 3 letras"
        : RESERVED_SLUGS.includes(form.slug)
          ? "Esse endereço é reservado"
          : null,
    ownerEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim()) ? null : "E-mail inválido",
    ownerPassword: form.ownerPassword.length < 8 ? "Senha com pelo menos 8 caracteres" : null,
    whatsapp:
      whatsDigits && (whatsDigits.length < 12 || whatsDigits.length > 13) ? "Use DDI + DDD + número, ex.: 55 85 99999-9999" : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  const show = (key: keyof typeof errors) => (tried ? errors[key] : null);

  function submit() {
    setTried(true);
    if (valid) create.mutate();
  }

  return (
    <div className="mb-8">
      <Section title="Nova loja" hint="Cria a vitrine e o acesso do dono ao painel. Envie o e-mail e a senha para o cliente.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome da loja" error={show("name")}>
            {(id) => (
              <input
                id={id}
                value={form.name}
                onChange={(e) => {
                  set("name", e.target.value);
                  if (!slugTouched) set("slug", slugify(e.target.value));
                }}
                maxLength={80}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Endereço da vitrine" error={show("slug")} hint={form.slug ? `Vitrine: /${form.slug}` : "Letras minúsculas, números e hífen"}>
            {(id) => (
              <input
                id={id}
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set("slug", slugify(e.target.value));
                }}
                maxLength={40}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
          <Field label="E-mail do dono (login)" error={show("ownerEmail")}>
            {(id) => (
              <input
                id={id}
                type="email"
                autoComplete="off"
                value={form.ownerEmail}
                onChange={(e) => set("ownerEmail", e.target.value)}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Senha inicial do dono" error={show("ownerPassword")} hint="Mínimo 8 caracteres. O dono pode pedir troca depois.">
            {(id) => (
              <input
                id={id}
                type="text"
                autoComplete="new-password"
                value={form.ownerPassword}
                onChange={(e) => set("ownerPassword", e.target.value)}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
          <Field label="WhatsApp da loja (opcional)" error={show("whatsapp")} hint="Com DDI e DDD. O dono pode mudar no painel.">
            {(id) => (
              <input
                id={id}
                type="tel"
                value={form.whatsapp ?? ""}
                onChange={(e) => set("whatsapp", e.target.value || null)}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
        </div>
        {create.error && (
          <p role="alert" className="text-sm font-semibold text-terracota">
            {errorMessage(create.error)}
          </p>
        )}
        <div className="flex gap-2">
          <Button onClick={submit} loading={create.isPending}>
            Cadastrar loja
          </Button>
          <Button variant="ghost" onClick={onDone}>
            Cancelar
          </Button>
        </div>
      </Section>
    </div>
  );
}
