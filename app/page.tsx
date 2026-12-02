import { ThemeScope } from "@/components/theme-scope";

/**
 * Página temporária só pra validar a Etapa 1 (tokens de tema, fontes, cores).
 * Será substituída pela landing real / redirecionamento na Etapa 2.
 */
export default function FoundationCheckPage() {
  return (
    <main className="flex-1 grid grid-cols-1 md:grid-cols-2">
      <ThemeScope theme="STREET" className="flex flex-col gap-6 p-8">
        <span className="text-sm uppercase tracking-widest text-store-muted">
          Tema Street
        </span>
        <h1 className="font-store-display text-4xl leading-none">
          Escolha a cor. Escolha o tamanho.
        </h1>
        <p className="font-store-body text-store-muted max-w-sm">
          Texto de corpo no tema street — fonte legível, base escura, verde-limão de destaque.
        </p>
        <button className="self-start rounded-md bg-store-accent px-5 py-3 font-store-display text-store-accent-foreground min-h-11 min-w-11">
          Peça pelo WhatsApp
        </button>
      </ThemeScope>

      <ThemeScope theme="REFINED" className="flex flex-col gap-6 p-8">
        <span className="text-sm uppercase tracking-widest text-store-muted">
          Tema Refined
        </span>
        <h1 className="font-store-display text-4xl leading-none">
          Peças atemporais, feitas pra durar.
        </h1>
        <p className="font-store-body text-store-muted max-w-sm">
          Texto de corpo no tema refined — base clara em bege, serifado, dourado de destaque.
        </p>
        <button className="self-start rounded-md bg-store-accent px-5 py-3 font-store-display text-store-accent-foreground min-h-11 min-w-11">
          Peça pelo WhatsApp
        </button>
      </ThemeScope>
    </main>
  );
}
