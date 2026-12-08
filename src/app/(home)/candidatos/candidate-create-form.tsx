"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import CheckboxesHub from "@/components/checkboxes-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";
import TextareasHub from "@/components/textareas-hub";

type CandidateCreateFormProps = {
  nivelesAcademicos: SelectHubOption[];
  disponibilidades: SelectHubOption[];
  cargos: SelectHubOption[];
  tags: SelectHubOption[];
  psicologas: SelectHubOption[];
  canAssignOwner: boolean;
  onCreated: () => void;
};

function optionalText(formData: FormData, name: string): string | null {
  const value = String(formData.get(name) ?? "").trim();
  return value || null;
}

export default function CandidateCreateForm({
  nivelesAcademicos,
  disponibilidades,
  cargos,
  tags,
  psicologas,
  canAssignOwner,
  onCreated,
}: CandidateCreateFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const requiredCatalogsAvailable = nivelesAcademicos.length > 0 && disponibilidades.length > 0;

  async function submitCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const ownerValue = String(formData.get("propietario_psicologa_fk") ?? "");

    try {
      const response = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombres: String(formData.get("nombres") ?? ""),
          apellidos: String(formData.get("apellidos") ?? ""),
          fecha_nacimiento: String(formData.get("fecha_nacimiento") ?? ""),
          telefono: String(formData.get("telefono") ?? ""),
          email: String(formData.get("email") ?? ""),
          nivel_academico_fk: Number(formData.get("nivel_academico_fk")),
          disponibilidad_fk: Number(formData.get("disponibilidad_fk")),
          referido_por: optionalText(formData, "referido_por"),
          observacion_cand: optionalText(formData, "observacion_cand"),
          notas: optionalText(formData, "notas"),
          cargos: formData.getAll("cargos").map(Number),
          tags: formData.getAll("tags").map(Number),
          ...(canAssignOwner && {
            propietario_psicologa_fk: ownerValue ? Number(ownerValue) : null,
          }),
        }),
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudo crear el aspirante");
      }

      form.reset();
      onCreated();
      router.refresh();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {!requiredCatalogsAvailable && (
        <p role="status" className="text-sm text-(--muted)">
          No se puede registrar un aspirante hasta que haya niveles académicos y disponibilidades en los catálogos.
        </p>
      )}

      <form onSubmit={submitCandidate} className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2">
        <InputsHub id="nombres" label="Nombres" name="nombres" required autoComplete="given-name" />
        <InputsHub id="apellidos" label="Apellidos" name="apellidos" required autoComplete="family-name" />
        <InputsHub id="fecha_nacimiento" label="Fecha de nacimiento" name="fecha_nacimiento" type="date" required />
        <InputsHub id="telefono" label="Teléfono" name="telefono" type="tel" required autoComplete="tel" />
        <InputsHub id="email" label="Correo electrónico" name="email" type="email" required autoComplete="email" />
        <SelectsHub
          id="nivel_academico_fk"
          label="Nivel académico"
          name="nivel_academico_fk"
          options={nivelesAcademicos}
          required
        />
        <SelectsHub
          id="disponibilidad_fk"
          label="Disponibilidad"
          name="disponibilidad_fk"
          options={disponibilidades}
          required
        />
        <CheckboxesHub
          id="cargos"
          label="Cargos"
          name="cargos"
          options={cargos}
          helpText="Puedes seleccionar varios cargos."
        />
        <CheckboxesHub
          id="tags"
          label="Etiquetas"
          name="tags"
          options={tags}
          helpText="Puedes seleccionar varias etiquetas."
        />
        {canAssignOwner ? (
          <SelectsHub
            id="propietario_psicologa_fk"
            label="Psicóloga propietaria"
            name="propietario_psicologa_fk"
            options={psicologas}
            placeholder="Sin asignar"
            defaultValue=""
          />
        ) : (
          <p className="self-end text-sm text-(--muted)">
            El aspirante quedará a tu nombre como propietaria.
          </p>
        )}
        <InputsHub id="referido_por" label="Referido por" name="referido_por" />
        <div className="md:col-span-2">
          <TextareasHub
            id="observacion_cand"
            label="Observaciones"
            name="observacion_cand"
          />
        </div>
        <div className="md:col-span-2">
          <TextareasHub id="notas" label="Notas" name="notas" />
        </div>
        <div className="sticky bottom-0 -mx-4 mt-1 border-t border-(--border) bg-(--surface) px-4 py-3 sm:-mx-6 sm:px-6 md:col-span-2">
          <ButtonsHub type="submit" variant="primary" disabled={submitting || !requiredCatalogsAvailable}>
            {submitting ? "Guardando…" : "Crear aspirante"}
          </ButtonsHub>
        </div>
      </form>
    </div>
  );
}
