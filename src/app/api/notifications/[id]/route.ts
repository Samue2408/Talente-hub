import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/auth";
import { markNotificationRead } from "@/lib/db/notifications";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Notificación no encontrada" }, { status: 404 });
  }

  try {
    const updated = await markNotificationRead(id, authorization.auth.user.id);
    if (!updated) {
      return NextResponse.json(
        { error: "Notificación no encontrada" },
        { status: 404 },
      );
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar la notificación" },
      { status: 500 },
    );
  }
}
