import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth/auth";
import { addSupportMessage } from "@/lib/db/support";

const messageSchema = z.object({
  content: z.string().trim().min(1).max(5000),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Mensaje inválido" },
      { status: 400 },
    );
  }

  try {
    const result = await addSupportMessage(authorization.auth, id, parsed.data.content);
    if (!result.ok) {
      if (result.reason === "not_found") {
        return NextResponse.json({ error: "Ticket no encontrado" }, { status: 404 });
      }
      if (result.reason === "resolved") {
        return NextResponse.json({ error: "El ticket está resuelto" }, { status: 409 });
      }
      if (result.reason === "reply_not_allowed") {
        return NextResponse.json(
          { error: "Podrás responder cuando el superadministrador te haya contestado." },
          { status: 409 },
        );
      }
      return NextResponse.json(
        { error: "El ticket cambió. Actualiza la página antes de responder." },
        { status: 409 },
      );
    }

    return NextResponse.json({ success: true, status: result.status });
  } catch {
    return NextResponse.json(
      { error: "No se pudo enviar el mensaje" },
      { status: 500 },
    );
  }
}
