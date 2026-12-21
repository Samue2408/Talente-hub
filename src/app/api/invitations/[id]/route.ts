import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { getClientIp } from "@/lib/auth/login";
import {
  isPublicActionRateLimited,
  recordPublicActionAttempt,
} from "@/lib/auth/login-rate-limit";
import {
  completeInvitation,
  completeRegistrationInvitation,
  getInvitationForm,
  InvitationConflictError,
  InvitationReferenceError,
  InvitationUnavailableError,
  revokeRegistrationInvitation,
} from "@/lib/db/invitations";
import {
  CV_MAX_BYTES,
  deleteCandidateCv,
  resolveCvFormat,
  storeInvitationCandidateCv,
  type CvFormat,
} from "@/lib/storage/cvs";
import { invitationRegisterSchema, invitationUpdateSchema } from "@/validation/invitations";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { id: rawId } = await params;
  const invitationId = Number(rawId);
  if (!Number.isSafeInteger(invitationId) || invitationId <= 0) {
    return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  }

  const revoked = await revokeRegistrationInvitation(authorization.auth, invitationId);
  if (!revoked) {
    return NextResponse.json({ error: "La invitación ya no está activa o no existe" }, { status: 409 });
  }

  return NextResponse.json({ success: true });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(request.headers);
  if (await isPublicActionRateLimited("invitation-submit", ip)) {
    return NextResponse.json(
      { error: "Demasiados intentos. Inténtalo más tarde" },
      { status: 429 },
    );
  }

  const { id: token } = await params;
  if (!token || token.length < 32 || token.length > 128) {
    await recordPublicActionAttempt("invitation-submit", ip);
    return NextResponse.json({ error: "Enlace de invitación inválido" }, { status: 404 });
  }

  let body: unknown;
  let cvFile: File | null = null;
  let cvFormat: CvFormat | null = null;
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }

    const payload = formData.get("payload");
    if (typeof payload !== "string") {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }
    try {
      body = JSON.parse(payload);
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }

    const uploadedFile = formData.get("cv");
    if (uploadedFile !== null && !(uploadedFile instanceof File)) {
      return NextResponse.json({ error: "Archivo de hoja de vida inválido" }, { status: 400 });
    }
    if (uploadedFile instanceof File && uploadedFile.size > 0) {
      if (uploadedFile.size > CV_MAX_BYTES) {
        return NextResponse.json({ error: "La hoja de vida no debe superar 10 MB" }, { status: 413 });
      }
      cvFormat = resolveCvFormat(uploadedFile);
      if (!cvFormat) {
        return NextResponse.json({ error: "Solo se permiten archivos PDF, DOC o DOCX" }, { status: 400 });
      }
      cvFile = uploadedFile;
    }
  } else {
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
    }
  }

  const lookup = await getInvitationForm(token);
  if (lookup.status !== "ok") {
    await recordPublicActionAttempt("invitation-submit", ip);
    const status = lookup.status === "not_found" ? 404 : 410;
    return NextResponse.json({ error: "El enlace de invitación ya no está disponible" }, { status });
  }
  if (cvFile && lookup.tipo !== "Invitacion") {
    return NextResponse.json(
      { error: "Este enlace no permite adjuntar una hoja de vida durante la actualización" },
      { status: 400 },
    );
  }

  try {
    if (lookup.tipo === "Invitacion") {
      const parsed = invitationRegisterSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json({ error: "Revisa los datos ingresados y las selecciones" }, { status: 400 });
      }
      let cvObjectKey: string | null = null;
      try {
        if (cvFile && cvFormat) {
          cvObjectKey = await storeInvitationCandidateCv(cvFile, cvFormat);
        }
        const result = await completeRegistrationInvitation(token, parsed.data, cvObjectKey);
        return NextResponse.json({ success: true, candidateId: result.candidateId });
      } catch (error) {
        if (cvObjectKey) {
          try {
            await deleteCandidateCv(cvObjectKey);
          } catch (cleanupError) {
            console.error("No se pudo eliminar la hoja de vida temporal", cleanupError);
          }
        }
        if (error instanceof InvitationUnavailableError) {
          return NextResponse.json(
            { error: "El enlace de invitación ya no está disponible" },
            { status: error.reason === "not_found" ? 404 : 410 },
          );
        }
        if (error instanceof InvitationConflictError) {
          return NextResponse.json({ error: error.message }, { status: 409 });
        }
        if (error instanceof InvitationReferenceError) {
          return NextResponse.json({ error: error.message }, { status: 400 });
        }
        return NextResponse.json(
          {
            error: cvFile
              ? "No se pudo cargar la hoja de vida ni completar el registro. Inténtalo de nuevo."
              : "No se pudieron guardar los cambios",
          },
          { status: 500 },
        );
      }
    }

    const parsed = invitationUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Revisa los datos ingresados y las selecciones" }, { status: 400 });
    }
    await completeInvitation(token, parsed.data);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof InvitationUnavailableError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.reason === "not_found" ? 404 : 410 },
      );
    }
    if (error instanceof InvitationConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof InvitationReferenceError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "No se pudieron guardar los cambios" }, { status: 500 });
  }
}
