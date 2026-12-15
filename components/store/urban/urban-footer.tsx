import { ArrowUpRight } from "lucide-react";
import { resolveImageUrl } from "@/lib/api/env";

interface UrbanFooterProps {
  name: string;
  tagline: string;
  logoUrl?: string | null;
  instagram?: string | null;
  instagramUrl: string | null;
  whatsappUrl: string | null;
  address?: string | null;
  businessInfo?: string | null;
}

export function UrbanFooter({
  name,
  tagline,
  logoUrl,
  instagram,
  instagramUrl,
  whatsappUrl,
  address,
  businessInfo,
}: UrbanFooterProps) {
  const logo = resolveImageUrl(logoUrl);
  const year = new Date().getFullYear();

  const contactLink =
    "inline-flex min-h-11 items-center gap-1 font-urban-body text-sm font-semibold hover:text-cream/70";

  return (
    <footer className="mt-20 bg-espresso text-cream [--focus-ring:var(--color-cream)] lg:mt-28">
      <div className="mx-auto max-w-[1440px] px-4 pb-6 pt-12 md:px-6 lg:px-8 lg:pt-16">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="mb-4 h-12 w-auto" />
            )}
            <p className="break-words font-urban-display text-[clamp(2.25rem,1rem+5vw,5rem)] uppercase leading-[0.9]">
              {name}
            </p>
            {tagline && <p className="mt-4 max-w-sm text-sm text-cream/75">{tagline}</p>}
          </div>

          <div className="md:col-span-3">
            <p className="font-urban-mono text-xs uppercase tracking-[0.2em] text-cream/60">Contato</p>
            <ul className="mt-3 flex flex-col">
              {instagramUrl && (
                <li>
                  <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className={contactLink}>
                    @{instagram} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                </li>
              )}
              {whatsappUrl && (
                <li>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={contactLink}>
                    WhatsApp <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    <span className="sr-only">(abre em nova aba)</span>
                  </a>
                </li>
              )}
            </ul>
          </div>

          {(address || businessInfo) && (
            <div className="md:col-span-3">
              <p className="font-urban-mono text-xs uppercase tracking-[0.2em] text-cream/60">Loja</p>
              {address && <address className="mt-3 text-sm not-italic leading-relaxed">{address}</address>}
              {businessInfo && (
                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-cream/75">{businessInfo}</p>
              )}
            </div>
          )}
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-cream/15 pt-4 font-urban-mono text-xs uppercase tracking-[0.15em] text-cream/60 sm:flex-row sm:justify-between">
          <p>
            © {year} {name}. Todos os direitos reservados.
          </p>
          <p>Pedidos pelo WhatsApp</p>
        </div>
      </div>
    </footer>
  );
}
