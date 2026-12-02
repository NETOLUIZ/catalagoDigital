import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicStore } from "@/lib/api/public";
import { ThemeScope } from "@/components/theme-scope";
import { StoreTopbar } from "@/components/store/store-topbar";
import { MarqueeStrip } from "@/components/store/marquee-strip";
import { StoreCatalog } from "@/components/store/store-catalog";

interface StorePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: StorePageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getPublicStore(slug);
  if (!store) return {};

  return {
    title: store.name,
    description: store.tagline,
    openGraph: {
      title: store.name,
      description: store.tagline,
    },
  };
}

export default async function StorePage({ params }: StorePageProps) {
  const { slug } = await params;
  const store = await getPublicStore(slug);
  if (!store) notFound();

  return (
    <ThemeScope theme={store.theme} className="flex min-h-screen flex-col">
      <StoreTopbar slug={store.slug} name={store.name} tagline={store.tagline} />
      <MarqueeStrip />
      <StoreCatalog products={store.products} theme={store.theme} />
    </ThemeScope>
  );
}
