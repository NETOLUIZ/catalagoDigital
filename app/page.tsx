import type { Metadata } from "next";
import Link from "next/link";
import { ThemeScope } from "@/components/theme-scope";

export const metadata: Metadata = {
  title: "Catálogo Virtual Korentech",
  description: "Vitrine digital com pedido pelo WhatsApp para lojas de moda, calçados e acessórios.",
};

/** Página da plataforma. As lojas ficam em /nome-da-loja. */
export default function RootPage() {
  const whatsapp = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.replace(/\D/g, "");

  return (
    <ThemeScope theme="URBAN" className="flex min-h-screen flex-col">
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-5 py-16">
        <p className="font-urban-mono text-xs uppercase tracking-[0.2em] text-terracota">Korentech</p>
        <h1 className="font-urban-display text-[length:var(--text-hero)] uppercase leading-[0.9] text-espresso">
          Catálogo virtual
        </h1>
        <p className="max-w-xl text-lg text-store-muted">
          Vitrine digital para lojas de roupas, calçados e acessórios: o cliente escolhe cor, tamanho e quantidade e
          envia o pedido direto no WhatsApp da loja.
        </p>
        <div className="flex flex-wrap gap-3">
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero saber do Catálogo Virtual.")}`}
              className="inline-flex min-h-11 items-center bg-espresso px-5 text-sm font-bold uppercase tracking-[0.1em] text-cream hover:bg-charcoal"
            >
              Quero minha vitrine
            </a>
          )}
          <Link
            href="/painel/login"
            className="inline-flex min-h-11 items-center border border-espresso px-5 text-sm font-bold uppercase tracking-[0.1em] text-espresso hover:bg-sand"
          >
            Acessar painel
          </Link>
        </div>
      </main>
    </ThemeScope>
  );
}
