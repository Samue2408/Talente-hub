/**
 * Reglas de formato de la hoja de vida, sin dependencias de servidor.
 * Las usan las rutas de API y el campo de carga de la interfaz, para que
 * la validación sea idéntica en ambos lados.
 */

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

export function cvContentTypeForExtension(extension: string): string {
  return MIME_BY_EXTENSION[extension.toLowerCase()] ?? "application/octet-stream";
}

/** Texto legible del tamaño de un archivo ("245 KB", "1,2 MB"). */
export function cvFileSizeLabel(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
