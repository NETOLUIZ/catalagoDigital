import { cn } from "cn";

interface TintedImageProps {
  src: string;
  /** Recorte da peça (PNG transparente) do MESMO arquivo/enquadramento de `src`. */
  maskSrc?: string | null;
  /** Cor a aplicar; sem ela (ou sem máscara) mostra a foto original. */
  tint?: string | null;
  alt: string;
  className?: string;
  imgClassName?: string;
}

/**
 * Troca a cor da peça sem trocar a foto: uma camada da cor, em `multiply`, recortada
 * pela máscara. Multiply preserva sombras, dobras e textura — funciona melhor com peça
 * clara (branca/creme). A máscara usa o canal alfa do PNG e é alinhada como `object-cover`.
 */
export function TintedImage({ src, maskSrc, tint, alt, className, imgClassName }: TintedImageProps) {
  const mask = maskSrc ? `url("${maskSrc}")` : undefined;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className={cn("h-full w-full object-cover object-center", imgClassName)} />
      {mask && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-[background-color,opacity] duration-300 ease-out"
          style={{
            backgroundColor: tint ?? "transparent",
            opacity: tint ? 1 : 0,
            mixBlendMode: "multiply",
            maskImage: mask,
            WebkitMaskImage: mask,
            maskSize: "cover",
            WebkitMaskSize: "cover",
            maskPosition: "center",
            WebkitMaskPosition: "center",
            maskRepeat: "no-repeat",
            WebkitMaskRepeat: "no-repeat",
          }}
        />
      )}
    </div>
  );
}
