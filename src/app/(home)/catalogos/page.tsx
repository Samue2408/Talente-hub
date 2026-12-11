import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/auth";
import CatalogsAdmin from "./catalogs-admin";

export default async function CatalogsPage() {
  const auth = await requirePageAuth();
  if (auth.user.role !== "SUPERADMIN") redirect("/dashboard");

  return <CatalogsAdmin />;
}
