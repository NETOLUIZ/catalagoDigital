"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { GOOGLE_CLIENT_ID } from "@/lib/api/google";

interface GoogleIdentity {
  initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
  renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

/** Botão oficial do Google. Não aparece sem NEXT_PUBLIC_GOOGLE_CLIENT_ID. */
export function GoogleButton({ onCredential }: { onCredential: (credential: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    callback.current = onCredential;
  });

  useEffect(() => {
    const id = window.google?.accounts.id;
    if (!ready || !id || !ref.current) return;
    id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => callback.current(r.credential) });
    id.renderButton(ref.current, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      locale: "pt-BR",
      width: Math.min(ref.current.offsetWidth, 400),
    });
  }, [ready]);

  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <div className="flex flex-col gap-4">
      <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)} />
      <div ref={ref} className="flex min-h-11 w-full justify-center" />
      <p className="text-center text-sm text-store-muted">ou com e-mail e senha</p>
    </div>
  );
}
