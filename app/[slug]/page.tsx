import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicStore } from "@/lib/api/public";
import { ThemeScope } from "@/components/theme-scope";
import { StoreTopbar } from "@/components/store/store-topbar";
import { MarqueeStrip } from "@/components/store/marquee-strip";
import { StoreCatalog } from "@/components/store/store-catalog";
import { UrbanStorefront } from "@/components/store/urban/urban-storefront";
import { brandCss } from "@/lib/brand";
import { effectivePrice, formatBRL } from "@/lib/catalog";
import { resolveImageUrl } from "@/lib/api/env";

interface StorePageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ p?: string | string[] }>;
}

export async function generateMetadata({ params, searchParams }: StorePageProps): Promise<Metadata> {
  const { slug } = await params;
  const { p } = await searchParams;
  const store = await getPublicStore(slug);
  if (!store) return {};

  // Link de produto (?p=id): a prévia do WhatsApp mostra a foto, o nome e o preço da peça.
  const product = typeof p === "string" ? store.products.find((item) => item.active && item.id === p) : undefined;
  const image = product ? resolveImageUrl(product.imageUrl ?? product.images?.[0]) : null;
  if (product) {
    const title = `${product.name} · ${formatBRL(effectivePrice(product))}`;
    const description = product.description || store.name;
    return {
      title: `${product.name} | ${store.name}`,
      description,
      openGraph: {
        title,
        description,
        siteName: store.name,
        ...(image && { images: [{ url: image, alt: product.name }] }),
      },
    };
  }

  return {
    title: store.name,
    description: store.tagline,
    openGraph: {
      title: store.name,
      description: store.tagline,
    },
  };
}

export default async function StorePage({ params, searchParams }: StorePageProps) {
  const { slug } = await params;
  const { p } = await searchParams;
  const store = await getPublicStore(slug);
  if (!store) notFound();

  if (store.theme === "URBAN") {
    return (
      <ThemeScope theme={store.theme}>
        {/* Cores e fonte da loja; valores validados em resolveBrand (só hex e fontes da lista). */}
        {store.brand && <style>{brandCss(store.brand)}</style>}
        <UrbanStorefront store={store} initialProductId={typeof p === "string" ? p : undefined} />
      </ThemeScope>
    );
  }

  return (
    <ThemeScope theme={store.theme} className="flex min-h-screen flex-col">
      <StoreTopbar slug={store.slug} name={store.name} tagline={store.tagline} />
      <MarqueeStrip />
      <StoreCatalog products={store.products} theme={store.theme} />
    </ThemeScope>
  );
}
