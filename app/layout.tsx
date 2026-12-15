import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Anton,
  Work_Sans,
  Playfair_Display,
  Source_Serif_4,
  Archivo_Black,
  Manrope,
  Space_Mono,
  Bebas_Neue,
  Montserrat,
  Syne,
  Cormorant_Garamond,
} from "next/font/google";
import { QueryProvider } from "@/components/providers/query-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Tema STREET: fonte de destaque pesada + corpo de texto legível
const streetDisplay = Anton({
  variable: "--font-street-display",
  weight: "400",
  subsets: ["latin"],
});

const streetBody = Work_Sans({
  variable: "--font-street-body",
  subsets: ["latin"],
});

// Tema REFINED: fonte de destaque serifada elegante + corpo serifado legível
const refinedDisplay = Playfair_Display({
  variable: "--font-refined-display",
  subsets: ["latin"],
});

const refinedBody = Source_Serif_4({
  variable: "--font-refined-body",
  subsets: ["latin"],
});

// Tema URBAN (editorial japonês): títulos, texto e preços/etiquetas
const urbanDisplay = Archivo_Black({
  variable: "--font-urban-display",
  weight: "400",
  subsets: ["latin"],
});

const urbanBody = Manrope({
  variable: "--font-urban-body",
  subsets: ["latin"],
});

const urbanMono = Space_Mono({
  variable: "--font-urban-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

// Fontes de título escolhidas pelo super admin por loja (lib/brand.ts).
// preload: false → o navegador só baixa a fonte se a vitrine usar.
const brandBebas = Bebas_Neue({ variable: "--font-brand-bebas", weight: "400", subsets: ["latin"], preload: false });
const brandMontserrat = Montserrat({ variable: "--font-brand-montserrat", weight: "800", subsets: ["latin"], preload: false });
const brandSyne = Syne({ variable: "--font-brand-syne", weight: "700", subsets: ["latin"], preload: false });
const brandCormorant = Cormorant_Garamond({
  variable: "--font-brand-cormorant",
  weight: ["500", "700"],
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  // Base das URLs absolutas (prévia de link no WhatsApp/redes). Defina NEXT_PUBLIC_SITE_URL em produção.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: "Catálogo Virtual",
  description: "Catálogo virtual multi-loja — Korentech",
  // Opta pela escala de texto do sistema operacional (Android/ChromeOS/iOS): 1rem acompanha o ajuste do usuário.
  other: { "text-scale": "scale" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={[
        geistSans.variable,
        geistMono.variable,
        streetDisplay.variable,
        streetBody.variable,
        refinedDisplay.variable,
        refinedBody.variable,
        urbanDisplay.variable,
        urbanBody.variable,
        urbanMono.variable,
        brandBebas.variable,
        brandMontserrat.variable,
        brandSyne.variable,
        brandCormorant.variable,
        "h-full antialiased",
      ].join(" ")}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
