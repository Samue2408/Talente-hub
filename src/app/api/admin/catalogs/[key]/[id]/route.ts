import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import {
  CatalogConflictError,
  CatalogInUseError,
  CatalogNotFoundError,
  deleteCatalogItem,
  isCatalogKey,
  updateCatalogItem,
} from "@/lib/db/catalogs";
import { catalogNameSchema } from "@/validation/catalogs";

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return id;
}

async function resolveTarget(params: Promise<{ key: string; id: string }>) {
  const { key, id: rawId } = await params;
  const id = parseId(rawId);
  if (!isCatalogKey(key) || !id) return null;
  return { key, id };
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ key: string; id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const target = await resolveTarget(params);
  if (!target) {
    return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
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
    const item = await updateCatalogItem(target.key, target.id, parsed.data.nombre);
    return NextResponse.json({ success: true, item });
  } catch (error) {
    if (error instanceof CatalogConflictError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof CatalogNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    return NextResponse.json(
      { error: "No se pudo actualizar el registro" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ key: string; id: string }> },
) {
  const authorization = await requireRole("SUPERADMIN");
  if (!authorization.ok) return authorization.response;

  const target = await resolveTarget(params);
  if (!target) {
    return NextResponse.json({ error: "Registro no encontrado" }, { status: 404 });
  }

  try {
    await deleteCatalogItem(target.key, target.id);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof CatalogInUseError) {
      return NextResponse.json(
        { error: error.message, usage: error.usage },
        { status: 409 },
      );
    }
    if (error instanceof CatalogNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }

    return NextResponse.json(
      { error: "No se pudo eliminar el registro" },
      { status: 500 },
    );
  }
}
