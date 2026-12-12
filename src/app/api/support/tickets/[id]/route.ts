import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/auth";
import {
  getSupportTicket,
  setSupportTicketStatus,
} from "@/lib/db/support";

const updateSchema = z.object({
  status: z.enum(["en_proceso", "resuelto"]),
});

function parseTicketId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const id = parseTicketId((await params).id);
  if (id === null) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  try {
    const detail = await getSupportTicket(authorization.auth, id);
    if (!detail) {
      return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
    }

    const canReply =
      authorization.auth.user.role === "SUPERADMIN"
        ? detail.ticket.estado !== "resuelto"
        : detail.ticket.estado === "esperando_psicologa";
    return NextResponse.json({ ...detail, canReply });
  } catch {
    return NextResponse.json(
      { error: "No se pudo cargar el ticket" },
      { status: 500 },
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const id = parseTicketId((await params).id);
  if (id === null) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json({ error: "Estado de ticket inválido" }, { status: 400 });
  }

  try {
    const result = await setSupportTicketStatus(
      authorization.auth,
      id,
      parsed.data.status,
    );
    if (result === "not_found") {
      return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
    }
    if (result === "unchanged") {
      return NextResponse.json({ error: "El ticket ya tiene ese estado" }, { status: 409 });
    }
    if (result === "conflict") {
      return NextResponse.json(
        { error: "El estado cambió. Actualiza la página e inténtalo de nuevo." },
        { status: 409 },
      );
    }
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "No se pudo actualizar el estado del ticket" },
      { status: 500 },
    );
  }
}
