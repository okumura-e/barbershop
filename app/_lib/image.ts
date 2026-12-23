// Regras para fotos: aceitamos uma URL http(s) ou uma imagem enviada pelo
// formulário, que chega como data URL (já reduzida no navegador).

export const MAX_IMAGE_DATA_URL_LENGTH = 400_000; // ~300 KB de imagem

const DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export const isDataImageUrl = (value: string) => DATA_URL_PATTERN.test(value);

export const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
};

export const isValidImageValue = (value: string) =>
  value === '' ||
  isHttpUrl(value) ||
  (isDataImageUrl(value) && value.length <= MAX_IMAGE_DATA_URL_LENGTH);

/** Normaliza no servidor: valor vazio vira null, valor inválido é rejeitado. */
export const sanitizeImageValue = (value?: string | null) => {
  const trimmed = value?.trim() ?? '';
  if (!trimmed) return null;
  if (!isValidImageValue(trimmed)) {
    throw new Error('Imagem inválida ou muito grande.');
  }
  return trimmed;
};
