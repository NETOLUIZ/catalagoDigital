/** "Continuar com Google": o navegador manda o ID token, o servidor confere com o Google. */
import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

/** { googleId, email } se o token for válido para este app; null caso contrário. */
export async function verifyGoogle(credential) {
  const audience = process.env.GOOGLE_CLIENT_ID;
  if (!audience) return null;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience });
    const payload = ticket.getPayload();
    if (!payload?.email || !payload.email_verified) return null;
    return { googleId: payload.sub, email: payload.email.toLowerCase() };
  } catch {
    return null;
  }
}
