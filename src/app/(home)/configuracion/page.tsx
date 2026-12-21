import { redirect } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/auth";
import { getUserById } from "@/lib/users/users.service";
import SettingsView from "./settings-view";

export default async function ConfiguracionPage() {
  const auth = await requirePageAuth();
  const user = await getUserById(auth.user.id);
  if (!user) redirect("/login");

  return (
    <SettingsView
      user={{
        nombres: user.nombres,
        apellidos: user.apellidos,
        email: user.email,
        telefono: user.telefono,
        role: auth.user.role,
      }}
    />
  );
}
