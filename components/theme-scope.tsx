import { cn } from "cn";
import type { StoreTheme } from "@/lib/api/types";

interface ThemeScopeProps {
  theme: StoreTheme;
  className?: string;
  children: React.ReactNode;
}

/**
 * Escopa os tokens semânticos --store-* (cor e fonte) via [data-theme].
 * Usado na vitrine pública e no preview de tema do painel admin —
 * nunca no resto do admin, que usa os tokens neutros do shadcn.
 */
export function ThemeScope({ theme, className, children }: ThemeScopeProps) {
  return (
    <div
      data-theme={theme.toLowerCase()}
      className={cn("bg-store-bg text-store-fg font-store-body", className)}
    >
      {children}
    </div>
  );
}
