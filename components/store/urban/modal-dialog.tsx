"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "cn";

interface ModalDialogProps {
  onClose: () => void;
  /** id do título visível do diálogo (preferido). Sem título visível, use `label`. */
  labelledBy?: string;
  label?: string;
  className?: string;
  /** Tema da loja (urban | street | refined): o diálogo é um portal e precisa carregar o próprio escopo. */
  theme?: string;
  children: ReactNode;
}

/**
 * Diálogo modal nativo (<dialog> + showModal()). O navegador deixa o resto da página inerte,
 * mantém o foco dentro do diálogo e trata o Esc, sem armadilha de foco escrita à mão.
 * O fundo escurecido e as animações de entrada/saída ficam por conta dos filhos.
 * A rolagem da página é travada em globals.css (body:has(dialog[open])).
 */
export function ModalDialog({ onClose, labelledBy, label, className, theme = "urban", children }: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
  }, []);

  // Ao fechar, devolve o foco a quem abriu o diálogo.
  useEffect(() => () => previousFocus.current?.focus(), []);

  return (
    <dialog
      ref={ref}
      data-theme={theme}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      onCancel={(event) => {
        // Esc: deixa o React fechar com a animação de saída em vez de sumir de uma vez.
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      className={cn(
        "fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-transparent p-0 font-urban-body text-inherit backdrop:bg-transparent",
        className
      )}
    >
      {children}
    </dialog>
  );
}
