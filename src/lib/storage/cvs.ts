import { getCloudflareContext } from "@opennextjs/cloudflare";

export const CV_MAX_BYTES = 10 * 1024 * 1024;

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const CV_ACCEPT_ATTRIBUTE = ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type CvFormat = {
  extension: string;
  contentType: string;
};

/**
 * Valida la extensión y, si el navegador la informa, también el tipo MIME.
 * Algunos sistemas envían `file.type` vacío para .doc/.docx, por eso la
 * extensión es la fuente principal.
 */
export function resolveCvFormat(file: File): CvFormat | null {
  const name = file.name.toLowerCase();
  const dotIndex = name.lastIndexOf(".");
  const extension = dotIndex >= 0 ? name.slice(dotIndex + 1) : "";
  const contentType = MIME_BY_EXTENSION[extension];
  if (!contentType) return null;

  const declaredType = file.type.trim().toLowerCase();
  if (declaredType && declaredType !== contentType) return null;

  return { extension, contentType };
}

function safeFilename(filename: string): string {
  return filename.replace(/[\\/:*?"<>|]/g, "-").slice(0, 180) || "hoja-de-vida";
}

async function getBucket(): Promise<R2Bucket> {
  const { env } = await getCloudflareContext();
  return (env as CloudflareEnv).CVS_BUCKET;
}

export async function storeCandidateCv(
  candidateId: number,
  file: File,
  format: CvFormat,
): Promise<string> {
  const key = `candidatos/${candidateId}/${crypto.randomUUID()}.${format.extension}`;
  return storeCv(key, file, format);
}

export async function storeInvitationCandidateCv(
  file: File,
  format: CvFormat,
): Promise<string> {
  const key = `candidatos/invitaciones/${crypto.randomUUID()}.${format.extension}`;
  return storeCv(key, file, format);
}

async function storeCv(key: string, file: File, format: CvFormat): Promise<string> {
  const bucket = await getBucket();

  await bucket.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: format.contentType },
    // Se guarda codificado para que el nombre original con acentos no rompa
    // los metadatos de R2; se decodifica al descargar.
    customMetadata: { filename: encodeURIComponent(safeFilename(file.name)) },
  });

  return key;
}

export async function loadCandidateCv(key: string): Promise<R2ObjectBody | null> {
  const bucket = await getBucket();
  return bucket.get(key);
}

export function cvContentTypeForExtension(extension: string): string {
  return MIME_BY_EXTENSION[extension.toLowerCase()] ?? "application/octet-stream";
}

export async function deleteCandidateCv(key: string): Promise<void> {
  const bucket = await getBucket();
  await bucket.delete(key);
}

export function decodeCvFilename(object: R2Object, fallbackExtension = "pdf"): string {
  const encoded = object.customMetadata?.filename;
  if (encoded) {
    try {
      return decodeURIComponent(encoded);
    } catch {
      // Si el metadato estuviera corrupto, usamos el nombre genérico.
    }
  }

  return `hoja-de-vida.${fallbackExtension}`;
}

export function contentDispositionFor(filename: string): string {
  const asciiFallback = filename
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/["\\]/g, "")
    .trim();
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  return `attachment; filename="${asciiFallback || "hoja-de-vida.pdf"}"; filename*=UTF-8''${encoded}`;
}
