import { redirect } from "next/navigation";
import { requirePasswordResetPageAuth } from "@/lib/auth/auth";
import ChangePasswordForm from "./change-password-form";

export default async function ChangePasswordPage() {
  const auth = await requirePasswordResetPageAuth();
  if (!auth.user.passwordResetRequired) redirect("/dashboard");

  return (
    <main className="flex min-h-dvh items-center justify-center bg-(--background) px-4 py-10">
      <section className="ui-panel w-full max-w-md space-y-5 p-6 sm:p-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold text-(--color-primary)">
            Actualiza tu contraseña
          </h1>
          <p className="text-sm text-(--muted)">
            El administrador restableció tu acceso. Define una contraseña nueva para continuar.
          </p>
        </header>
        <ChangePasswordForm />
      </section>
    </main>
  );
}
