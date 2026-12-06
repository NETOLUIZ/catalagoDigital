import type { Metadata } from "next";
import { SuperShell } from "@/components/admin/super-shell";

export const metadata: Metadata = {
  title: "Plataforma — Korentech",
  robots: { index: false, follow: false },
};

export default function SuperLayout({ children }: { children: React.ReactNode }) {
  return <SuperShell>{children}</SuperShell>;
}
