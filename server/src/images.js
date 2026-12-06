import sharp from "sharp";

/** Lado maior da foto salva: cobre banner em tela cheia sem pesar no 4G. */
const MAX_SIDE = 1920;

/**
 * Converte qualquer foto enviada (JPG, PNG, WEBP) em WebP leve.
 * Gira conforme o EXIF (foto de celular), reduz se passar de 1920px e mantém
 * a transparência (recortes da troca de cor continuam funcionando).
 * Lança erro se o arquivo não for uma imagem de verdade.
 */
export function toWebp(input) {
  return sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
}
