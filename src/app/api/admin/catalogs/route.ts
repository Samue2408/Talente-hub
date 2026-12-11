import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { listCatalogs } from "@/lib/db/catalogs";

export async function GET() {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  try {
    return NextResponse.json({ catalogs: await listCatalogs() });
  } catch {
    return NextResponse.json(
      { error: "No se pudieron cargar los catálogos" },
      { status: 500 },
    );
  }
}
