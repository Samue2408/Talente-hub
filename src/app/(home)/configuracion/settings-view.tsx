"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";

type SettingsUser = {
  nombres: string;
  apellidos: string;
  email: string;
  telefono: string | null;
  role: "SUPERADMIN" | "PSICOLOGA";
};

type ApiError = { error?: string; success?: boolean };

export default function SettingsView({ user }: { user: SettingsUser }) {
  const router = useRouter();
  const [profileSubmitting, setProfileSubmitting] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSubmitting(true);
    setProfileError("");
    setProfileNotice("");

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombres: formData.get("nombres"),
          apellidos: formData.get("apellidos"),
          telefono: formData.get("telefono") || null,
        }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el perfil");

      setProfileNotice("Datos personales actualizados.");
      router.refresh();
    } catch (saveError) {
      setProfileError(saveError instanceof Error ? saveError.message : "Error inesperado");
    } finally {
      setProfileSubmitting(false);
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordSubmitting(true);
    setPasswordError("");
    setPasswordNotice("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      setPasswordError("Las contraseñas no coinciden.");
      setPasswordSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: formData.get("currentPassword"),
          password,
          confirmPassword,
        }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo cambiar la contraseña");

      form.reset();
      setPasswordNotice("Contraseña actualizada. Las demás sesiones fueron cerradas.");
    } catch (saveError) {
      setPasswordError(saveError instanceof Error ? saveError.message : "Error inesperado");
    } finally {
      setPasswordSubmitting(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Configuración"
        description="Administra tus datos personales y la seguridad de tu cuenta."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard
          title="Datos personales"
          description="Tu correo es la identidad de acceso y no se puede modificar."
        >
          <form onSubmit={saveProfile} className="space-y-4">
            <InputsHub
              id="nombres"
              name="nombres"
              label="Nombres"
              icon="user"
              defaultValue={user.nombres}
              required
              maxLength={100}
              autoComplete="given-name"
            />
            <InputsHub
              id="apellidos"
              name="apellidos"
              label="Apellidos"
              icon="user"
              defaultValue={user.apellidos}
              required
              maxLength={100}
              autoComplete="family-name"
            />
            <InputsHub
              id="telefono"
              name="telefono"
              label="Teléfono (opcional)"
              icon="phone"
              type="tel"
              defaultValue={user.telefono ?? ""}
              maxLength={20}
              autoComplete="tel"
            />
            <div>
              <span className="ui-field-label">Correo electrónico</span>
              <div className="ui-field-control text-(--muted)">{user.email}</div>
              <p className="mt-1.5 text-xs text-(--muted)">
                Rol: {user.role === "SUPERADMIN" ? "Superadmin" : "Psicóloga"}
              </p>
            </div>
            {profileError && <FeedbackBanner tone="error">{profileError}</FeedbackBanner>}
            {profileNotice && <FeedbackBanner tone="success">{profileNotice}</FeedbackBanner>}
            <div className="flex justify-end pt-2">
              <ButtonsHub type="submit" variant="primary" disabled={profileSubmitting}>
                {profileSubmitting ? "Guardando…" : "Guardar cambios"}
              </ButtonsHub>
            </div>
          </form>
        </SurfaceCard>

        <SurfaceCard
          title="Cambiar contraseña"
          description="Necesitas tu contraseña actual para definir una nueva."
        >
          <form onSubmit={savePassword} className="space-y-4">
            <InputsHub
              id="currentPassword"
              name="currentPassword"
              label="Contraseña actual"
              icon="lock"
              type="password"
              showPasswordToggle
              maxLength={128}
              autoComplete="current-password"
              required
            />
            <InputsHub
              id="password"
              name="password"
              label="Nueva contraseña"
              icon="lock"
              type="password"
              showPasswordToggle
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
            />
            <InputsHub
              id="confirmPassword"
              name="confirmPassword"
              label="Confirma la nueva contraseña"
              icon="lock"
              type="password"
              showPasswordToggle
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
            />
            {passwordError && <FeedbackBanner tone="error">{passwordError}</FeedbackBanner>}
            {passwordNotice && <FeedbackBanner tone="success">{passwordNotice}</FeedbackBanner>}
            <div className="flex justify-end pt-2">
              <ButtonsHub type="submit" variant="primary" disabled={passwordSubmitting}>
                {passwordSubmitting ? "Actualizando…" : "Actualizar contraseña"}
              </ButtonsHub>
            </div>
          </form>
        </SurfaceCard>
      </div>
    </PageContainer>
  );
}
