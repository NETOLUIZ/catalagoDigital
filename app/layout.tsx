import type { Metadata } from "next";
import {
  Geist,
  Geist_Mono,
  Anton,
  Work_Sans,
  Playfair_Display,
  Source_Serif_4,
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

export const metadata: Metadata = {
  title: "Catálogo Virtual",
  description: "Catálogo virtual multi-loja — Korentech",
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
        "h-full antialiased",
      ].join(" ")}
    >
      <body className="min-h-full flex flex-col">
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  );
}
