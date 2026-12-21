"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import CheckboxesHub from "@/components/checkboxes-hub";
import CuocMultiSelect from "@/components/cuoc-multi-select";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";
import TextareasHub from "@/components/textareas-hub";
import { CANDIDATE_GENDER_OPTIONS } from "@/lib/candidate-profile";
import {
  DEPARTMENT_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  getCitiesByDepartment,
  validateDocumentNumber,
} from "@/lib/candidate-catalogs";
import type { CandidateDetail } from "@/lib/db/candidates";

type CandidateFormProps = {
  nivelesAcademicos: SelectHubOption[];
  disponibilidades: SelectHubOption[];
  cargos: SelectHubOption[];
  tags: SelectHubOption[];
  psicologas: SelectHubOption[];
  canAssignOwner?: boolean;
  mode?: "create" | "edit";
  candidate?: CandidateDetail;
  onSaved?: () => void;
};

function optionalText(formData: FormData, name: string): string | null {
  const value = String(formData.get(name) ?? "").trim();
  return value || null;
}

export default function CandidateForm({
  nivelesAcademicos,
  disponibilidades,
  cargos,
  tags,
  psicologas,
  canAssignOwner = false,
  mode = "create",
  candidate,
  onSaved,
}: CandidateFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [selectedCv, setSelectedCv] = useState<File | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState(
    candidate?.departamento_codigo ?? "",
  );
  const [selectedCity, setSelectedCity] = useState(candidate?.ciudad_codigo ?? "");
  const cityOptions = getCitiesByDepartment(selectedDepartment).map((city) => ({
    value: city.code,
    label: city.name,
  }));
  const isEdit = mode === "edit" && candidate !== undefined;
  const cvHelpText = !isEdit
    ? "Se cargará al crear el aspirante."
    : candidate.cv_object_key
      ? "Si seleccionas otro archivo, reemplazará el actual al guardar."
      : "Se cargará al guardar los cambios.";
  const requiredCatalogsAvailable =
    nivelesAcademicos.length > 0 && disponibilidades.length > 0;
  const selectedCargos = candidate?.cargos.map((cargo) => String(cargo.id)) ?? [];
  const selectedTags = candidate?.tags.map((tag) => String(tag.id)) ?? [];

  async function submitCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const ownerValue = String(formData.get("propietario_psicologa_fk") ?? "");
    const tipoDocumento = String(formData.get("tipo_documento") ?? "");
    const numeroDocumento = String(formData.get("numero_documento") ?? "").trim();

    try {
      const documentError = validateDocumentNumber(tipoDocumento, numeroDocumento);
      if (documentError) throw new Error(documentError);

      const endpoint = isEdit ? `/api/candidates/${candidate.id}` : "/api/candidates";
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombres: String(formData.get("nombres") ?? ""),
          apellidos: String(formData.get("apellidos") ?? ""),
          tipo_documento: tipoDocumento,
          numero_documento: numeroDocumento,
          departamento_codigo: String(formData.get("departamento_codigo") ?? ""),
          ciudad_codigo: String(formData.get("ciudad_codigo") ?? ""),
          fecha_nacimiento: String(formData.get("fecha_nacimiento") ?? ""),
          genero: String(formData.get("genero") ?? "") || null,
          profesion_manual: String(formData.get("profesion_manual") ?? "") || null,
          telefono: String(formData.get("telefono") ?? ""),
          email: String(formData.get("email") ?? ""),
          nivel_academico_fk: Number(formData.get("nivel_academico_fk")),
          disponibilidad_fk: Number(formData.get("disponibilidad_fk")),
          referido_por: optionalText(formData, "referido_por"),
          observacion_cand: optionalText(formData, "observacion_cand"),
          notas: optionalText(formData, "notas"),
          cargos: formData.getAll("cargos").map(Number),
          tags: formData.getAll("tags").map(Number),
          profesiones_cuoc: JSON.parse(String(formData.get("profesiones_cuoc") ?? "[]") || "[]"),
          ...(!isEdit && canAssignOwner
            ? {
                propietario_psicologa_fk: ownerValue ? Number(ownerValue) : null,
              }
            : {}),
        }),
      });

      const result = (await response.json()) as { error?: string; candidateId?: number };
      if (!response.ok) {
        throw new Error(
          result.error ??
            (isEdit ? "No se pudo actualizar el aspirante" : "No se pudo crear el aspirante"),
        );
      }

      const savedCandidateId = isEdit ? candidate.id : result.candidateId;
      if (selectedCv && savedCandidateId) {
        const cvForm = new FormData();
        cvForm.set("file", selectedCv);
        const cvResponse = await fetch(`/api/candidates/${savedCandidateId}/cv`, { method: "POST", body: cvForm });
        const cvResult = (await cvResponse.json().catch(() => ({}))) as { error?: string };
        if (!cvResponse.ok) {
          throw new Error(
            cvResult.error ??
              (isEdit
                ? "El aspirante se actualizó, pero no se pudo cargar la hoja de vida"
                : "El aspirante se creó, pero no se pudo cargar la hoja de vida"),
          );
        }
      }

      if (!isEdit) form.reset();
      onSaved?.();

      if (isEdit) {
        router.push(`/candidatos/${candidate.id}`);
      } else if (result.candidateId) {
        router.push(`/candidatos/${result.candidateId}`);
      }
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
          No se puede guardar un aspirante hasta que haya niveles académicos y disponibilidades en los catálogos.
        </p>
      )}

      <form
        onSubmit={submitCandidate}
        className="grid min-w-0 grid-cols-1 gap-5 md:grid-cols-2"
      >
        <InputsHub
          id="nombres"
          label="Nombres"
          name="nombres"
          required
          autoComplete="given-name"
          defaultValue={candidate?.nombres}
        />
        <InputsHub
          id="apellidos"
          label="Apellidos"
          name="apellidos"
          required
          autoComplete="family-name"
          defaultValue={candidate?.apellidos}
        />
        <SelectsHub
          id="tipo_documento"
          label="Tipo de documento"
          name="tipo_documento"
          options={DOCUMENT_TYPE_OPTIONS}
          required
          defaultValue={candidate?.tipo_documento ?? ""}
        />
        <InputsHub
          id="numero_documento"
          label="Número de documento"
          name="numero_documento"
          required
          autoComplete="off"
          defaultValue={candidate?.numero_documento ?? undefined}
        />
        <InputsHub
          id="fecha_nacimiento"
          label="Fecha de nacimiento"
          name="fecha_nacimiento"
          type="date"
          required
          defaultValue={candidate?.fecha_nacimiento}
        />
        <SelectsHub
          id="genero"
          label="Género"
          name="genero"
          options={CANDIDATE_GENDER_OPTIONS}
          placeholder="No especificado"
          defaultValue={candidate?.genero ?? ""}
          helpText="Dato opcional para apoyar la búsqueda de perfiles."
        />
        <InputsHub
          id="telefono"
          label="Teléfono"
          name="telefono"
          type="tel"
          required
          autoComplete="tel"
          defaultValue={candidate?.telefono}
        />
        <InputsHub
          id="email"
          label="Correo electrónico"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={candidate?.email}
        />
        <SelectsHub
          id="departamento_codigo"
          label="Departamento de residencia"
          name="departamento_codigo"
          options={DEPARTMENT_OPTIONS}
          required
          value={selectedDepartment}
          onChange={(event) => {
            setSelectedDepartment(event.target.value);
            setSelectedCity("");
          }}
        />
        <SelectsHub
          id="ciudad_codigo"
          label="Ciudad de residencia"
          name="ciudad_codigo"
          options={cityOptions}
          required
          value={selectedCity}
          onChange={(event) => setSelectedCity(event.target.value)}
          disabled={!selectedDepartment}
          placeholder={
            selectedDepartment ? "Selecciona una ciudad" : "Selecciona primero el departamento"
          }
        />
        <InputsHub
          id="referido_por"
          label="Referido por"
          name="referido_por"
          defaultValue={candidate?.referido_por ?? undefined}
        />
        <SelectsHub
          id="nivel_academico_fk"
          label="Nivel académico"
          name="nivel_academico_fk"
          options={nivelesAcademicos}
          required
          defaultValue={candidate ? String(candidate.nivel_academico_fk) : undefined}
        />
        <SelectsHub
          id="disponibilidad_fk"
          label="Disponibilidad"
          name="disponibilidad_fk"
          options={disponibilidades}
          required
          defaultValue={candidate ? String(candidate.disponibilidad_fk) : undefined}
        />
        {!isEdit && canAssignOwner && (
          <SelectsHub
            id="propietario_psicologa_fk"
            label="Psicóloga propietaria"
            name="propietario_psicologa_fk"
            options={psicologas}
            placeholder="Sin asignar"
            defaultValue=""
          />
        )}
        {!isEdit && !canAssignOwner && (
          <p className="self-end pb-2 text-sm text-(--muted)">
            El aspirante quedará a tu nombre como propietaria.
          </p>
        )}
        <div className="md:col-span-2">
          <CuocMultiSelect
            id="profesiones_cuoc"
            label="Profesiones"
            name="profesiones_cuoc"
            defaultValues={candidate?.profesiones_cuoc ?? []}
            manualName="profesion_manual"
            defaultManualValue={candidate?.profesion_manual}
            helpText="Busca en CUOC. Si no encuentras la profesión, puedes guardar una opción manual."
          />
        </div>
        <div className="md:col-span-2">
          <CheckboxesHub
            id="cargos"
            label="Cargos"
            name="cargos"
            options={cargos}
            defaultValues={selectedCargos}
            helpText="Puedes seleccionar varios cargos."
          />
        </div>
        <div className="md:col-span-2">
          <CheckboxesHub
            id="tags"
            label="Etiquetas"
            name="tags"
            options={tags}
            defaultValues={selectedTags}
            helpText="Puedes seleccionar varias etiquetas."
          />
        </div>
        <div className="md:col-span-2">
          <TextareasHub
            id="observacion_cand"
            label="Observaciones"
            name="observacion_cand"
            defaultValue={candidate?.observacion_cand ?? undefined}
          />
        </div>
        <div className="md:col-span-2">
          <TextareasHub
            id="notas"
            label="Notas"
            name="notas"
            defaultValue={candidate?.notas ?? undefined}
          />
        </div>

        <div className="md:col-span-2 rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-4">
          {isEdit && candidate?.cv_object_key && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-(--foreground)">
                Ya hay una hoja de vida cargada.
              </p>
              <ButtonsHub
                href={`/api/candidates/${candidate.id}/cv`}
                download
                variant="secondary"
                icon="file-text"
              >
                Descargar actual
              </ButtonsHub>
            </div>
          )}
          {isEdit && !candidate?.cv_object_key && (
            <p className="mb-3 text-sm text-(--muted)">
              Este aspirante aún no tiene una hoja de vida cargada.
            </p>
          )}
          <p className="mb-2 text-xs font-medium text-(--foreground)">
            Súbela sin certificados y procura que tenga máximo 2 páginas.
          </p>
          <label className="block">
            <span className="ui-field-label">Hoja de vida (opcional)</span>
            <input
              id="cv"
              name="cv"
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="ui-field-control mt-1.5"
              onChange={(e) => setSelectedCv(e.target.files?.[0] ?? null)}
            />
          </label>
          <p className="mt-2 text-xs text-(--muted)">
            PDF, DOC o DOCX. Máximo 10 MB. {cvHelpText}
          </p>
          {selectedCv && <p className="mt-2 text-xs text-(--foreground)">Archivo seleccionado: {selectedCv.name}</p>}
        </div>
        <div
          className="mt-1 flex flex-wrap items-center justify-end gap-3 border-t border-(--border) pt-4 md:col-span-2"
        >
          {isEdit && candidate && (
            <ButtonsHub href={`/candidatos/${candidate.id}`} variant="ghost">
              Cancelar
            </ButtonsHub>
          )}
          <ButtonsHub
            type="submit"
            variant="primary"
            disabled={submitting || !requiredCatalogsAvailable}
          >
            {submitting
              ? "Guardando…"
              : isEdit
                ? "Guardar cambios"
                : "Crear aspirante"}
          </ButtonsHub>
        </div>
      </form>
    </div>
  );
}
