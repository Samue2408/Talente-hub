"use client";

import { FormEvent, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import CheckboxesHub from "@/components/checkboxes-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";
import type { InvitationFormCandidate } from "@/lib/db/invitations";

type InvitationFormProps = {
  token: string;
  candidate: InvitationFormCandidate;
  nivelesAcademicos: SelectHubOption[];
  disponibilidades: SelectHubOption[];
  cargos: SelectHubOption[];
  tags: SelectHubOption[];
};

export default function InvitationForm({
  token,
  candidate,
  nivelesAcademicos,
  disponibilidades,
  cargos,
  tags,
}: InvitationFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submitUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const formData = new FormData(event.currentTarget);

    try {
      const response = await fetch(`/api/invitations/${token}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telefono: String(formData.get("telefono") ?? ""),
          email: String(formData.get("email") ?? ""),
          nivel_academico_fk: Number(formData.get("nivel_academico_fk")),
          disponibilidad_fk: Number(formData.get("disponibilidad_fk")),
          cargos: formData.getAll("cargos").map(Number),
          tags: formData.getAll("tags").map(Number),
        }),
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudieron guardar los cambios");
      }

      setDone(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Error inesperado al guardar los cambios",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="space-y-3">
        <FeedbackBanner tone="success">
          Tus datos fueron actualizados correctamente.
        </FeedbackBanner>
        <p className="text-sm text-(--muted)">
          Ya puedes cerrar esta página. Este enlace quedó utilizado y no volverá
          a funcionar.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submitUpdate} className="space-y-5">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}

      <div className="rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) px-3.5 py-3">
        <p className="text-xs font-semibold text-(--muted)">Aspirante</p>
        <p className="mt-0.5 text-sm font-semibold text-(--foreground)">
          {candidate.nombres} {candidate.apellidos}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <InputsHub
          id="telefono"
          label="Teléfono"
          name="telefono"
          type="tel"
          required
          autoComplete="tel"
          defaultValue={candidate.telefono}
        />
        <InputsHub
          id="email"
          label="Correo electrónico"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={candidate.email}
        />
        <SelectsHub
          id="nivel_academico_fk"
          label="Nivel académico"
          name="nivel_academico_fk"
          options={nivelesAcademicos}
          required
          defaultValue={String(candidate.nivel_academico_fk)}
        />
        <SelectsHub
          id="disponibilidad_fk"
          label="Disponibilidad"
          name="disponibilidad_fk"
          options={disponibilidades}
          required
          defaultValue={String(candidate.disponibilidad_fk)}
        />
        <div className="sm:col-span-2">
          <CheckboxesHub
            id="cargos"
            label="Cargos de interés"
            name="cargos"
            options={cargos}
            defaultValues={candidate.cargos.map(String)}
            helpText="Puedes seleccionar varios cargos."
          />
        </div>
        <div className="sm:col-span-2">
          <CheckboxesHub
            id="tags"
            label="Etiquetas"
            name="tags"
            options={tags}
            defaultValues={candidate.tags.map(String)}
            helpText="Puedes seleccionar varias etiquetas."
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-(--border) pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-(--muted)">
          Al guardar, el enlace quedará utilizado.
        </p>
        <ButtonsHub
          type="submit"
          variant="primary"
          disabled={submitting}
          className="w-full sm:w-auto"
        >
          {submitting ? "Guardando…" : "Guardar mis datos"}
        </ButtonsHub>
      </div>
    </form>
  );
}
