"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ExternalLink, RotateCcw, X } from "lucide-react";
import { cn } from "cn";
import {
  createInvoices,
  getStoreDetail,
  resetOwnerPassword,
  setInvoiceStatus,
  updateStore,
  type CreateInvoicesInput,
  type UpdateStoreInput,
} from "@/lib/api/super";
import { formatBRL } from "@/lib/catalog";
import { formatDate, invoiceStatusLabel } from "@/lib/billing";
import { useAuthStore } from "@/lib/store/auth-store";
import { BrandEditor } from "@/components/admin/brand-editor";
import { StoreLink } from "@/components/admin/store-link";
import { Button, Field, PageHeader, Section, Toggle, errorMessage, inputClass } from "@/components/admin/ui";
import type { Invoice, InvoiceStatus, SuperStoreDetail } from "@/lib/api/types";

export default function LojaDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const token = useAuthStore((s) => s.token)!;
  const store = useQuery({ queryKey: ["super-store", id], queryFn: () => getStoreDetail(token, id) });

  return (
    <>
      <Link
        href="/super/lojas"
        className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-bold uppercase tracking-wider text-espresso"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Lojas
      </Link>
      <PageHeader
        meta={store.data ? `/${store.data.slug}` : undefined}
        title={store.data?.name ?? "Loja"}
        action={
          store.data && (
            <a
              href={`/${store.data.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1 px-2 text-xs font-bold uppercase tracking-wider text-espresso hover:bg-sand"
            >
              Ver vitrine <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          )
        }
      />
      {store.isPending && <p className="text-store-muted">Carregando…</p>}
      {store.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(store.error)}
        </p>
      )}
      {store.data && <StoreLink slug={store.data.slug} storeName={store.data.name} />}
      {store.data && (
        <div className="flex flex-col gap-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="flex flex-col gap-6">
              <StoreDataForm key={store.data.id + store.data.slug} store={store.data} />
              <PasswordForm storeId={store.data.id} />
            </div>
            <Invoices store={store.data} />
          </div>
          <BrandEditor key={store.data.id} store={store.data} />
        </div>
      )}
    </>
  );
}

function StoreDataForm({ store }: { store: SuperStoreDetail }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<UpdateStoreInput>({
    name: store.name,
    slug: store.slug,
    active: store.active,
    ownerEmail: store.ownerEmail ?? "",
  });
  const save = useMutation({
    mutationFn: () => updateStore(token, store.id, form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["super-store", store.id] });
      queryClient.invalidateQueries({ queryKey: ["super-stores"] });
    },
  });
  const set = <K extends keyof UpdateStoreInput>(key: K, value: UpdateStoreInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <Section title="Dados da loja">
      <Field label="Nome">
        {(id) => <input id={id} value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} />}
      </Field>
      <Field label="Endereço da vitrine" hint="Mudar quebra links que o cliente já divulgou.">
        {(id) => (
          <input
            id={id}
            value={form.slug}
            onChange={(e) => set("slug", e.target.value.toLowerCase())}
            className={cn(inputClass, "font-urban-mono")}
          />
        )}
      </Field>
      <Field label="E-mail do dono (login)">
        {(id) => (
          <input id={id} type="email" value={form.ownerEmail} onChange={(e) => set("ownerEmail", e.target.value)} className={inputClass} />
        )}
      </Field>
      <Toggle
        checked={form.active}
        onChange={(v) => set("active", v)}
        label="Loja ativa"
        hint="Desativada, a vitrine sai do ar (o painel do dono continua acessível)."
      />
      {save.error && (
        <p role="alert" className="text-sm font-semibold text-terracota">
          {errorMessage(save.error)}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button onClick={() => save.mutate()} loading={save.isPending}>
          Salvar
        </Button>
        {save.isSuccess && !save.isPending && <p role="status" className="text-sm font-semibold">Salvo.</p>}
      </div>
    </Section>
  );
}

function PasswordForm({ storeId }: { storeId: string }) {
  const token = useAuthStore((s) => s.token)!;
  const [password, setPassword] = useState("");
  const reset = useMutation({
    mutationFn: () => resetOwnerPassword(token, storeId, password),
    onSuccess: () => setPassword(""),
  });

  return (
    <Section title="Senha do dono" hint="Defina uma nova senha e envie ao cliente.">
      <Field label="Nova senha" hint="Mínimo 8 caracteres.">
        {(id) => (
          <input
            id={id}
            type="text"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={cn(inputClass, "font-urban-mono")}
          />
        )}
      </Field>
      {reset.error && (
        <p role="alert" className="text-sm font-semibold text-terracota">
          {errorMessage(reset.error)}
        </p>
      )}
      <div className="flex items-center gap-3">
        <Button variant="secondary" onClick={() => reset.mutate()} loading={reset.isPending} disabled={password.length < 8}>
          Trocar senha
        </Button>
        {reset.isSuccess && <p role="status" className="text-sm font-semibold">Senha trocada.</p>}
      </div>
    </Section>
  );
}

function nextMonthISO() {
  const now = new Date();
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 10));
  return d.toISOString().slice(0, 10);
}

function Invoices({ store }: { store: SuperStoreDetail }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ description: "Mensalidade", amount: "", firstDueDate: nextMonthISO(), months: "12" });
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["super-store", store.id] });
    queryClient.invalidateQueries({ queryKey: ["super-stores"] });
  };
  const create = useMutation({
    mutationFn: (input: CreateInvoicesInput) => createInvoices(token, store.id, input),
    onSuccess: refresh,
  });
  const status = useMutation({
    mutationFn: ({ id, value }: { id: string; value: InvoiceStatus }) => setInvoiceStatus(token, id, value),
    onSuccess: refresh,
  });

  function submit() {
    const amount = Number(form.amount.replace(/\./g, "").replace(",", "."));
    const months = Number(form.months);
    if (!(amount > 0)) return setFormError("Informe o valor");
    if (!form.firstDueDate) return setFormError("Informe o primeiro vencimento");
    if (!(months >= 1 && months <= 36)) return setFormError("Parcelas entre 1 e 36");
    setFormError(null);
    create.mutate({ description: form.description.trim() || "Mensalidade", amount, firstDueDate: form.firstDueDate, months });
  }

  const open = store.invoices.filter((i) => i.status === "PENDING");
  const openTotal = open.reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <Section
        title="Lançar cobranças"
        hint="Cria as mensalidades de uma vez. O cliente vê cada uma no painel dele, com QR Code Pix."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Descrição">
            {(id) => (
              <input
                id={id}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                maxLength={60}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Valor de cada parcela (R$)">
            {(id) => (
              <input
                id={id}
                inputMode="decimal"
                placeholder="149,90"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
          <Field label="1º vencimento">
            {(id) => (
              <input
                id={id}
                type="date"
                value={form.firstDueDate}
                onChange={(e) => setForm((f) => ({ ...f, firstDueDate: e.target.value }))}
                className={inputClass}
              />
            )}
          </Field>
          <Field label="Quantidade de meses" hint="1 = cobrança avulsa (ex.: implantação).">
            {(id) => (
              <input
                id={id}
                type="number"
                min={1}
                max={36}
                value={form.months}
                onChange={(e) => setForm((f) => ({ ...f, months: e.target.value }))}
                className={cn(inputClass, "font-urban-mono")}
              />
            )}
          </Field>
        </div>
        {(formError || create.error) && (
          <p role="alert" className="text-sm font-semibold text-terracota">
            {formError ?? errorMessage(create.error)}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button onClick={submit} loading={create.isPending}>
            Lançar
          </Button>
          {create.isSuccess && !create.isPending && (
            <p role="status" className="text-sm font-semibold">
              {create.data.created} {create.data.created === 1 ? "cobrança criada" : "cobranças criadas"}.
            </p>
          )}
        </div>
      </Section>

      <Section title="Cobranças" hint={open.length ? `${open.length} em aberto · ${formatBRL(openTotal)}` : undefined}>
        {status.error && (
          <p role="alert" className="text-sm font-semibold text-terracota">
            {errorMessage(status.error)}
          </p>
        )}
        {store.invoices.length === 0 ? (
          <p className="text-sm text-store-muted">Nenhuma cobrança lançada.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line">
            {store.invoices.map((inv) => (
              <InvoiceRow
                key={inv.id}
                invoice={inv}
                busy={status.isPending && status.variables?.id === inv.id}
                onStatus={(value) => status.mutate({ id: inv.id, value })}
              />
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function InvoiceRow({
  invoice,
  busy,
  onStatus,
}: {
  invoice: Invoice;
  busy: boolean;
  onStatus: (status: InvoiceStatus) => void;
}) {
  const tone =
    invoice.status === "PAID"
      ? "bg-espresso text-cream"
      : invoice.status === "CANCELED"
        ? "bg-line text-store-muted"
        : invoice.overdue
          ? "bg-terracota text-cream"
          : "bg-sand text-charcoal";

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-semibold", invoice.status === "CANCELED" && "line-through text-store-muted")}>
          {invoice.description}
        </p>
        <p className="font-urban-mono text-xs text-store-muted">
          vence {formatDate(invoice.dueDate)}
          {invoice.paidAt && ` · pago em ${new Date(invoice.paidAt).toLocaleDateString("pt-BR")}`}
        </p>
      </div>
      <span className="font-urban-mono text-sm font-bold">{formatBRL(invoice.amount)}</span>
      <span className={cn("px-1.5 py-0.5 font-urban-mono text-[10px] font-bold uppercase", tone)}>
        {invoiceStatusLabel(invoice)}
      </span>
      <div className="flex">
        {invoice.status === "PENDING" ? (
          <>
            <Button variant="ghost" className="px-2" loading={busy} onClick={() => onStatus("PAID")}>
              <Check className="h-4 w-4" aria-hidden="true" /> Pago
            </Button>
            <Button
              variant="ghost"
              className="px-2"
              disabled={busy}
              onClick={() => onStatus("CANCELED")}
              aria-label={`Cancelar ${invoice.description}`}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            className="px-2"
            loading={busy}
            onClick={() => onStatus("PENDING")}
            aria-label={`Reabrir ${invoice.description}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </li>
  );
}
