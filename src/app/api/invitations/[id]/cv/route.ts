import { NextResponse } from "next/server";
import { hashToken } from "@/lib/auth/session";
import { getClientIp } from "@/lib/auth/login";
import {
  isPublicActionRateLimited,
  recordPublicActionAttempt,
} from "@/lib/auth/login-rate-limit";
import { getDatabase } from "@/lib/db/client";
import {
  clearCandidateCvKey,
  setCandidateCvKey,
} from "@/lib/db/candidates";
import {
  contentDispositionFor,
  cvContentTypeForExtension,
  decodeCvFilename,
  CV_MAX_BYTES,
  deleteCandidateCv,
  loadCandidateCv,
  resolveCvFormat,
  storeCandidateCv,
} from "@/lib/storage/cvs";

const INVITATION_TYPE_UPDATE = "Actualizacion";

async function resolveActiveUpdateInvitation(token: string) {
  const db = await getDatabase();
  const tokenHash = await hashToken(token);
  const row = await db
    .prepare(`
      SELECT i.id, i.tipo, i.estado, i.expires_at, i.used_at, c.id AS candidate_id, c.cv_object_key
      FROM invitaciones i
      INNER JOIN candidatos c ON c.id = i.candidato_fk
      WHERE i.token_hash = ?
      LIMIT 1
    `)
    .bind(tokenHash)
    .first<{
      id: number;
      tipo: string;
      estado: string;
      expires_at: string;
      used_at: string | null;
      candidate_id: number;
      cv_object_key: string | null;
    }>();

  if (!row) return { ok: false as const, status: 404, error: "Enlace de invitación inválido" };
  if (row.tipo !== INVITATION_TYPE_UPDATE) {
    return { ok: false as const, status: 400, error: "Este enlace no permite actualizar la hoja de vida" };
  }

  const expiresAtMs = Date.parse(row.expires_at);
  const expired = !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
  if (row.estado !== "active" || row.used_at || expired) {
    return { ok: false as const, status: 410, error: "Este enlace ya no está disponible" };
  }

  return { ok: true as const, row };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(request.headers);
  if (await isPublicActionRateLimited("invitation-cv", ip)) {
    return NextResponse.json(
      { error: "Demasiados intentos. Inténtalo más tarde" },
      { status: 429 },
    );
  }

  const { id: token } = await params;
  if (!token || token.length < 32 || token.length > 128) {
    await recordPublicActionAttempt("invitation-cv", ip);
    return NextResponse.json({ error: "Enlace de invitación inválido" }, { status: 404 });
  }

  const invitation = await resolveActiveUpdateInvitation(token);
  if (!invitation.ok) {
    return NextResponse.json({ error: invitation.error }, { status: invitation.status });
  }

  const key = invitation.row.cv_object_key;
  if (!key) {
    return NextResponse.json({ error: "Hoja de vida no encontrada" }, { status: 404 });
  }

  const object = await loadCandidateCv(key);
  if (!object) {
    return NextResponse.json({ error: "Hoja de vida no encontrada" }, { status: 404 });
  }

  const fallbackExtension = key.split(".").pop() || "pdf";
  const headers = new Headers();
  headers.set("Content-Type", cvContentTypeForExtension(fallbackExtension));
  headers.set(
    "Content-Disposition",
    contentDispositionFor(decodeCvFilename(object, fallbackExtension)),
  );
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(await object.arrayBuffer(), { headers });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(request.headers);
  if (await isPublicActionRateLimited("invitation-cv", ip)) {
    return NextResponse.json(
      { error: "Demasiados intentos. Inténtalo más tarde" },
      { status: 429 },
    );
  }

  const { id: token } = await params;
  if (!token || token.length < 32 || token.length > 128) {
    await recordPublicActionAttempt("invitation-cv", ip);
    return NextResponse.json({ error: "Enlace de invitación inválido" }, { status: 404 });
  }

  const invitation = await resolveActiveUpdateInvitation(token);
  if (!invitation.ok) {
    await recordPublicActionAttempt("invitation-cv", ip);
    return NextResponse.json({ error: invitation.error }, { status: invitation.status });
  }

  const formData = await request.formData();
  const file = formData.get("cv");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Selecciona un archivo PDF, DOC o DOCX" }, { status: 400 });
  }
  if (file.size > CV_MAX_BYTES) {
    return NextResponse.json({ error: "La hoja de vida no debe superar 10 MB" }, { status: 400 });
  }

  const format = resolveCvFormat(file);
  if (!format) {
    return NextResponse.json({ error: "Solo se permiten archivos PDF, DOC o DOCX" }, { status: 400 });
  }

  const previousKey = invitation.row.cv_object_key;
  const key = await storeCandidateCv(invitation.row.candidate_id, file, format);
  try {
    await setCandidateCvKey(invitation.row.candidate_id, key);
  } catch {
    await deleteCandidateCv(key).catch(() => undefined);
    return NextResponse.json({ error: "No se pudo actualizar la hoja de vida" }, { status: 500 });
  }

  if (previousKey && previousKey !== key) {
    await deleteCandidateCv(previousKey).catch(() => undefined);
  }

  return NextResponse.json({ success: true });
}
