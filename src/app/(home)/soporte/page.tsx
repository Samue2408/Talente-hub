import { requirePageAuth } from "@/lib/auth/auth";
import SupportCenter from "./support-center";

export default async function SupportPage() {
  const auth = await requirePageAuth();
  return <SupportCenter role={auth.user.role} />;
}
