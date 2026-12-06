"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, updateSettings } from "@/lib/api/super";
import { useAuthStore } from "@/lib/store/auth-store";
import { Button, Field, PageHeader, Section, errorMessage, inputClass } from "@/components/admin/ui";
import type { PlatformSettings } from "@/lib/api/types";

export default function PixPage() {
  const token = useAuthStore((s) => s.token)!;
  const settings = useQuery({ queryKey: ["super-settings"], queryFn: () => getSettings(token) });

  return (
    <>
      <PageHeader meta="Recebimento" title="Pix" />
      {settings.isPending && <p className="text-store-muted">Carregando…</p>}
      {settings.error && (
        <p role="alert" className="font-semibold text-terracota">
          {errorMessage(settings.error)}
        </p>
      )}
      {settings.data && <PixForm initial={settings.data} />}
    </>
  );
}

function PixForm({ initial }: { initial: PlatformSettings }) {
  const token = useAuthStore((s) => s.token)!;
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    pixKey: initial.pixKey ?? "",
    pixName: initial.pixName ?? "",
    pixCity: initial.pixCity ?? "",
  });
  const save = useMutation({
    mutationFn: () => updateSettings(token, form),
    onSuccess: (data) => {
      queryClient.setQueryData(["super-settings"], data);
      setForm({ pixKey: data.pixKey ?? "", pixName: data.pixName ?? "", pixCity: data.pixCity ?? "" });
    },
  });

  return (
    <div className="max-w-xl">
      <Section
        title="Conta que recebe as mensalidades"
        hint="Os QR Codes mostrados aos clientes são gerados com estes dados. Confira com cuidado: um erro aqui manda o pagamento para outra conta."
      >
        <Field label="Chave Pix" hint="E-mail, CPF, CNPJ, telefone com +55 ou chave aleatória.">
          {(id) => (
            <input
              id={id}
              value={form.pixKey}
              onChange={(e) => setForm((f) => ({ ...f, pixKey: e.target.value }))}
              className={`${inputClass} font-urban-mono`}
            />
          )}
        </Field>
        <Field label="Nome do recebedor" hint="Como está no banco (aparece para quem paga).">
          {(id) => (
            <input
              id={id}
              value={form.pixName}
              onChange={(e) => setForm((f) => ({ ...f, pixName: e.target.value }))}
              maxLength={60}
              className={inputClass}
            />
          )}
        </Field>
        <Field label="Cidade">
          {(id) => (
            <input
              id={id}
              value={form.pixCity}
              onChange={(e) => setForm((f) => ({ ...f, pixCity: e.target.value }))}
              maxLength={40}
              className={inputClass}
            />
          )}
        </Field>
        {save.error && (
          <p role="alert" className="text-sm font-semibold text-terracota">
            {errorMessage(save.error)}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button onClick={() => save.mutate()} loading={save.isPending}>
            Salvar
          </Button>
          {save.isSuccess && !save.isPending && (
            <p role="status" className="text-sm font-semibold">
              Salvo. Faça um Pix de teste de valor baixo para confirmar.
            </p>
          )}
        </div>
      </Section>
    </div>
  );
}
