/** Vazio = botão do Google escondido. */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";

/** Lê o e-mail do ID token só para mostrar na tela; quem valida é o servidor. */
export function emailFromCredential(credential: string): string {
  try {
    const payload = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).email ?? "";
  } catch {
    return "";
  }
}
