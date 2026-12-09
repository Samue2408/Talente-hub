import { NextResponse } from "next/server";
import { requireAuth, requireRole } from "@/lib/auth/auth";
import {
  clearCandidateCvKey,
  getCandidateCvRecord,
  setCandidateCvKey,
} from "@/lib/db/candidates";
import {
  CV_MAX_BYTES,
  contentDispositionFor,
  cvContentTypeForExtension,
  decodeCvFilename,
  deleteCandidateCv,
  loadCandidateCv,
  resolveCvFormat,
  storeCandidateCv,
} from "@/lib/storage/cvs";

function parseCandidateId(rawId: string): number | null {
  const candidateId = Number(rawId);
  if (!Number.isSafeInteger(candidateId) || candidateId <= 0) return null;
  return candidateId;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const candidateId = parseCandidateId(rawId);
  if (!candidateId) {
    return NextResponse.json({ error: "Hoja de vida no encontrada" }, { status: 404 });
  }

  const candidate = await getCandidateCvRecord(authorization.auth, candidateId);
  if (!candidate?.cv_object_key) {
    return NextResponse.json({ error: "Hoja de vida no encontrada" }, { status: 404 });
  }

  const object = await loadCandidateCv(candidate.cv_object_key);
  if (!object) {
    return NextResponse.json({ error: "Hoja de vida no encontrada" }, { status: 404 });
  }

  const fallbackExtension = candidate.cv_object_key.split(".").pop() || "pdf";
  const headers = new Headers();
  // No usamos object.writeHttpMetadata(): en el proxy local de R2 intenta
  // serializar un objeto nativo y falla. La extensión de la clave es la
  // fuente confiable del tipo de archivo.
  headers.set("Content-Type", cvContentTypeForExtension(fallbackExtension));
  headers.set(
    "Content-Disposition",
    contentDispositionFor(decodeCvFilename(object, fallbackExtension)),
  );
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  // Se materializa en memoria (máx. 10 MB) para no depender del tipo de
  // stream que entregue el runtime local de R2.
  const buffer = await object.arrayBuffer();
  return new Response(buffer, { headers });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const candidateId = parseCandidateId(rawId);
  if (!candidateId) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  // La consulta aplica el alcance de propiedad en SQL.
  const candidate = await getCandidateCvRecord(authorization.auth, candidateId);
  if (!candidate) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json(
      { error: "Selecciona un archivo de hoja de vida" },
      { status: 400 },
    );
  }

  if (file.size > CV_MAX_BYTES) {
    return NextResponse.json(
      { error: "La hoja de vida supera el límite de 10 MB" },
      { status: 413 },
    );
  }

  const format = resolveCvFormat(file);
  if (!format) {
    return NextResponse.json(
      { error: "Formato no permitido. Adjunta un archivo PDF, DOC o DOCX" },
      { status: 400 },
    );
  }

  let newKey: string;
  try {
    newKey = await storeCandidateCv(candidateId, file, format);
  } catch {
    return NextResponse.json(
      { error: "No se pudo guardar la hoja de vida" },
      { status: 500 },
    );
  }

  try {
    await setCandidateCvKey(candidateId, newKey);
  } catch {
    await deleteCandidateCv(newKey).catch(() => undefined);
    return NextResponse.json(
      { error: "No se pudo actualizar el aspirante" },
      { status: 500 },
    );
  }

  // Reemplazo: el objeto anterior se elimina después de confirmar el nuevo.
  if (candidate.cv_object_key) {
    await deleteCandidateCv(candidate.cv_object_key).catch(() => undefined);
  }

  return NextResponse.json({ success: true, cv_object_key: newKey }, { status: 201 });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const candidateId = parseCandidateId(rawId);
  if (!candidateId) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  const candidate = await getCandidateCvRecord(authorization.auth, candidateId);
  if (!candidate) {
    return NextResponse.json({ error: "Aspirante no encontrado" }, { status: 404 });
  }

  if (!candidate.cv_object_key) {
    return NextResponse.json({ success: true });
  }

  await clearCandidateCvKey(candidateId);
  await deleteCandidateCv(candidate.cv_object_key).catch(() => undefined);

  return NextResponse.json({ success: true });
}
