/**
 * Pix estático "copia e cola" (BR Code / EMV-MPM, Manual de Padrões para
 * Iniciação do Pix — BCB). Sem dependências.
 */

const field = (id, value) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** CRC16-CCITT-FALSE (poly 0x1021, init 0xFFFF), exigido no campo 63. */
export function crc16(text) {
  let crc = 0xffff;
  for (const byte of Buffer.from(text, "utf8")) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

/** Nome e cidade: sem acento, maiúsculas, só caracteres seguros, no tamanho do padrão. */
const clean = (text, max) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9 .-]/g, "")
    .trim()
    .toUpperCase()
    .slice(0, max);

/**
 * Chave Pix válida → forma canônica, ou null.
 * Aceita e-mail, CPF (11 dígitos), CNPJ (14), telefone (+55…) e chave aleatória (EVP).
 */
export function normalizePixKey(input) {
  const key = String(input ?? "").trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key)) return key.toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key) && key.length <= 77) return key.toLowerCase();
  if (key.startsWith("+")) {
    const digits = key.replace(/\D/g, "");
    return /^55\d{10,11}$/.test(digits) ? `+${digits}` : null;
  }
  const digits = key.replace(/\D/g, "");
  if (digits.length === 11 || digits.length === 14) return digits;
  return null;
}

/**
 * @param {{ key: string, name: string, city: string, amount: number, txid?: string }} p
 */
export function buildPixPayload({ key, name, city, amount, txid }) {
  const tx = (txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";
  const payload =
    field("00", "01") +
    field("26", field("00", "br.gov.bcb.pix") + field("01", key)) +
    field("52", "0000") +
    field("53", "986") +
    field("54", amount.toFixed(2)) +
    field("58", "BR") +
    field("59", clean(name, 25)) +
    field("60", clean(city, 15)) +
    field("62", field("05", tx)) +
    "6304";
  return payload + crc16(payload);
}
