"use client";

import { useState, type FormEvent } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";

export default function ChangePasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password") ?? "");
    const confirmPassword = String(formData.get("confirmPassword") ?? "");
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      setSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, confirmPassword }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar la contraseña");
      window.location.assign("/dashboard");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Error inesperado");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <InputsHub
        id="password"
        name="password"
        label="Nueva contraseña"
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
        type="password"
        showPasswordToggle
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
        required
      />
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      <ButtonsHub type="submit" variant="primary" disabled={submitting} className="w-full">
        {submitting ? "Actualizando…" : "Actualizar contraseña"}
      </ButtonsHub>
    </form>
  );
}
