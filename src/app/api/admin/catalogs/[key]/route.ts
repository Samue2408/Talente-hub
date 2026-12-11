import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  CatalogConflictError,
  createCatalogItem,
  isCatalogKey,
} from "@/lib/db/catalogs";
import { catalogNameSchema } from "@/validation/catalogs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const { key } = await params;
  if (!isCatalogKey(key)) {
    return NextResponse.json({ error: "Catálogo no encontrado" }, { status: 404 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = catalogNameSchema.safeParse(input);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Revisa el nombre; es obligatorio y admite hasta 80 caracteres" },
      { status: 400 },
    );
  }

  try {
    const item = await createCatalogItem(key, parsed.data.nombre);
    return NextResponse.json({ success: true, item }, { status: 201 });
  } catch (error) {
    if (error instanceof CatalogConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    return NextResponse.json(
      { error: "No se pudo crear el registro" },
      { status: 500 },
    );
  }
}
