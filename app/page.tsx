import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { ThemeScope } from "@/components/theme-scope";

export const metadata: Metadata = {
  title: "Catálogo Virtual Korentech",
  description: "Vitrine digital com pedido pelo WhatsApp para lojas de moda, calçados e acessórios.",
};

const BENEFITS = [
  "Vitrine com o endereço da sua loja",
  "Painel para cadastrar produtos e banners",
  "Pedidos direto no seu WhatsApp",
];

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
        <section aria-labelledby="plano" className="border border-espresso bg-sand/40 p-5 sm:p-6">
          <p className="font-urban-mono text-xs uppercase tracking-[0.2em] text-terracota">7 dias grátis</p>
          <h2 id="plano" className="mt-1 font-urban-display text-xl uppercase text-espresso">
            Plano mensal
          </h2>
          <p className="mt-3 text-espresso">
            <span className="font-urban-display text-4xl">R$ 49,90</span>
            <span className="text-store-muted"> por mês</span>
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-charcoal">
            {BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2">
                <Check className="mt-1 h-4 w-4 shrink-0 text-terracota" aria-hidden="true" />
                {benefit}
              </li>
            ))}
          </ul>
          <Link
            href="/cadastro"
            className="mt-6 flex min-h-12 items-center justify-center bg-espresso px-5 text-sm font-bold uppercase tracking-[0.1em] text-cream transition-colors duration-150 hover:bg-charcoal"
          >
            Testar 7 dias grátis
          </Link>
          <p className="mt-2 text-center text-sm text-store-muted">Sem cartão. O pagamento é por Pix.</p>
        </section>
        <div className="flex flex-wrap gap-3">
          {whatsapp && (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero saber do Catálogo Virtual.")}`}
              className="inline-flex min-h-11 items-center border border-espresso px-5 text-sm font-bold uppercase tracking-[0.1em] text-espresso hover:bg-sand"
            >
              Tirar dúvida
            </a>
          )}
          <Link
            href="/painel/login"
            className="inline-flex min-h-11 items-center border border-espresso px-5 text-sm font-bold uppercase tracking-[0.1em] text-espresso hover:bg-sand"
          >
            Já tenho loja
          </Link>
        </div>
        <Link href="/privacidade" className="inline-flex min-h-11 w-fit items-center text-sm text-store-muted underline underline-offset-4">
          Política de Privacidade
        </Link>
      </main>
    </ThemeScope>
  );
}
