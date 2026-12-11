import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth/auth";
import { searchCuoc } from "@/lib/cuoc";

export async function GET(request: Request) {
  const authorization = await requireRole(["PSICOLOGA", "SUPERADMIN"]);
  if (!authorization.ok) return authorization.response;

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results = searchCuoc(q, 20);
  return NextResponse.json({ results });
}
