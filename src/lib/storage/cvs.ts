import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { CvFormat } from "./cv-format";

// Las reglas puras de formato viven en `cv-format.ts` (también las usa la
// interfaz); se reexportan aquí para que las rutas de API sigan importando
// desde un solo módulo.
export {
  CV_ACCEPT_ATTRIBUTE,
  CV_MAX_BYTES,
  cvContentTypeForExtension,
  resolveCvFormat,
  type CvFormat,
} from "./cv-format";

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
