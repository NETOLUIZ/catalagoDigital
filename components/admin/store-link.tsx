"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, MessageCircle } from "lucide-react";

/** Endereço público da vitrine. Em produção vem de NEXT_PUBLIC_SITE_URL. */
export function storeUrl(slug: string) {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin;
  return `${base.replace(/\/$/, "")}/${slug}`;
}

/** Link do catálogo para o lojista copiar e mandar aos clientes. */
export function StoreLink({ slug, storeName }: { slug: string; storeName: string }) {
  const [copied, setCopied] = useState(false);
  const url = storeUrl(slug);
  const message = `Confira o catálogo da ${storeName}: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Navegadores sem permissão de área de transferência: seleciona o texto para copiar à mão.
      const el = document.getElementById("store-link-url");
      if (el) window.getSelection()?.selectAllChildren(el);
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <section aria-labelledby="store-link-title" className="mb-6 rounded-[4px] border-2 border-espresso p-4">
      <p id="store-link-title" className="font-urban-mono text-[11px] uppercase tracking-[0.15em] text-store-muted">
        Link do catálogo · envie para seus clientes
      </p>
      <p id="store-link-url" className="mt-1 break-all font-urban-mono text-base font-bold text-espresso">
        {url}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-espresso px-4 text-sm font-bold uppercase tracking-[0.1em] text-cream hover:bg-charcoal"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Copiado!" : "Copiar link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] border border-espresso px-4 text-sm font-bold uppercase tracking-[0.1em] text-espresso hover:bg-sand"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar no WhatsApp
        </a>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-[2px] px-3 text-sm font-bold uppercase tracking-[0.1em] text-espresso hover:bg-sand"
        >
          Abrir <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
