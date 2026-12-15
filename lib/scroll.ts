/** Rola até o elemento; sem animação para quem pediu movimento reduzido (behavior "smooth" em JS ignora a preferência). */
export function scrollToId(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
}
