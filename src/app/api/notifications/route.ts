import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/auth";
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
} from "@/lib/db/notifications";

export async function GET(request: Request) {
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  try {
    if (new URL(request.url).searchParams.get("summary") === "1") {
      return NextResponse.json({
        unreadCount: await getUnreadNotificationCount(authorization.auth.user.id),
      });
    }

    return NextResponse.json(
      await listNotifications(authorization.auth.user.id),
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudieron cargar las notificaciones" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const authorization = await requireAuth();
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  if (
    !input ||
    typeof input !== "object" ||
    !("markAllRead" in input) ||
    input.markAllRead !== true
  ) {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  try {
    await markAllNotificationsRead(authorization.auth.user.id);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudieron actualizar las notificaciones" },
      { status: 500 },
    );
  }
}
