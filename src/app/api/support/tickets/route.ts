import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/auth";
import {
  createSupportTicket,
  listSupportTickets,
} from "@/lib/db/support";

const createTicketSchema = z.object({
  subject: z.string().trim().min(1).max(150),
  message: z.string().trim().min(1).max(5000),
});

export async function GET() {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  try {
    const tickets = await listSupportTickets(authorization.auth);
    return NextResponse.json({ tickets });
  } catch {
    return NextResponse.json(
      { error: "No se pudieron cargar los tickets" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const authorization = await requireRole("PSICOLOGA");
  if (!authorization.ok) return authorization.response;

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createTicketSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Datos del ticket inválidos" },
      { status: 400 },
    );
  }

  try {
    const ticketId = await createSupportTicket(
      authorization.auth.user.id,
      parsed.data.subject,
      parsed.data.message,
    );
    return NextResponse.json({ success: true, ticketId }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo crear el ticket" },
      { status: 500 },
    );
  }
}
