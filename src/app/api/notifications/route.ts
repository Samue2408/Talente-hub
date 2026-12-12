import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth, requireRole } from "@/lib/auth/auth";
import {
  createAdminNotification,
  getUnreadNotificationCount,
  InvalidNotificationRecipientsError,
  listNotifications,
  markAllNotificationsRead,
} from "@/lib/db/notifications";

const createAdminNotificationSchema = z.object({
  recipientIds: z.array(z.number().int().positive()).min(1),
  title: z.string().trim().min(1).max(120),
  message: z.string().trim().min(1).max(4000),
  href: z.string().trim().max(512).nullable().refine(
    (value) => value === null || isInternalNotificationPath(value),
    "El destino debe ser una ruta interna de la aplicación",
  ),
});

function isInternalNotificationPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) {
    return false;
  }
  if (/[\u0000-\u001f]/.test(path)) return false;

  try {
    return new URL(path, "https://talente-hub.invalid").origin === "https://talente-hub.invalid";
  } catch {
    return false;
  }
}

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

export async function POST(request: Request) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createAdminNotificationSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Revisa los datos del aviso" },
      { status: 400 },
    );
  }

  try {
    const sentCount = await createAdminNotification(authorization.auth, {
      recipientIds: parsed.data.recipientIds,
      title: parsed.data.title,
      message: parsed.data.message,
      href: parsed.data.href,
    });
    return NextResponse.json({ success: true, sentCount });
  } catch (error) {
    if (error instanceof InvalidNotificationRecipientsError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "No se pudo enviar el aviso" },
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
