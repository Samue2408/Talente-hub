"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";

type CandidateOwnerFormProps = {
  candidateId: number;
  currentOwnerId: number | null;
  psychologists: SelectHubOption[];
};

export default function CandidateOwnerForm({
  candidateId,
  currentOwnerId,
  psychologists,
}: CandidateOwnerFormProps) {
  const router = useRouter();
  const initialValue = currentOwnerId ? String(currentOwnerId) : "";
  const [ownerId, setOwnerId] = useState(initialValue);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const changed = ownerId !== initialValue;

  async function submitOwner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/candidates/${candidateId}/owner`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propietario_psicologa_fk: ownerId ? Number(ownerId) : null,
        }),
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudo actualizar la asignación");
      }

      setSuccess("Asignación actualizada.");
      router.refresh();
    } catch (submitError) {
      // Si el servidor rechaza el cambio, el select vuelve al valor real
      // para no mostrar una propietaria que no se llegó a guardar.
      setOwnerId(initialValue);
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Error inesperado al asignar el aspirante",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submitOwner} className="space-y-3">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {success && <FeedbackBanner tone="success">{success}</FeedbackBanner>}

      <SelectsHub
        id="propietario_psicologa_fk"
        label="Psicóloga propietaria"
        options={psychologists}
        placeholder="Sin asignar"
        value={ownerId}
        onChange={(event) => {
          setOwnerId(event.target.value);
          setSuccess("");
        }}
        helpText="La transferencia conserva el creador, los datos y la hoja de vida."
      />

      <ButtonsHub
        type="submit"
        variant="secondary"
        disabled={saving || !changed}
        className="w-full"
      >
        {saving ? "Guardando…" : "Actualizar asignación"}
      </ButtonsHub>
    </form>
  );
}
