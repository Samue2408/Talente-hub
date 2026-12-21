"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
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
import type { InvitationFormCandidate } from "@/lib/db/invitations";

type InvitationFormProps = {
  token: string;
  mode: "update" | "register";
  candidate?: InvitationFormCandidate;
  nivelesAcademicos: SelectHubOption[];
  disponibilidades: SelectHubOption[];
  cargos: SelectHubOption[];
  tags: SelectHubOption[];
};

export default function InvitationForm({
  token,
  mode,
  candidate,
  nivelesAcademicos,
  disponibilidades,
  cargos,
  tags,
}: InvitationFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [cvMessage, setCvMessage] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState(
    candidate?.departamento_codigo ?? "",
  );
  const [selectedCity, setSelectedCity] = useState(candidate?.ciudad_codigo ?? "");
  const cvInputRef = useRef<HTMLInputElement>(null);
  const isRegister = mode === "register";
  const cityOptions = getCitiesByDepartment(selectedDepartment).map((city) => ({
    value: city.code,
    label: city.name,
  }));
  const cvHelpText = isRegister
    ? "Se guardará al enviar el registro."
    : candidate?.has_cv
      ? "Si adjuntas otra, reemplazará la actual al guardar tus datos."
      : "Se guardará al enviar el formulario.";

  function chooseCv(event: ChangeEvent<HTMLInputElement>) {
    setCvMessage("");
    setError("");
    setCvFile(event.target.files?.[0] ?? null);
  }

  async function submitUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setCvMessage("");

    const formData = new FormData(event.currentTarget);

    try {
      const tipoDocumento = String(formData.get("tipo_documento") ?? "");
      const numeroDocumento = String(formData.get("numero_documento") ?? "").trim();
      const documentError = validateDocumentNumber(tipoDocumento, numeroDocumento);
      if (documentError) throw new Error(documentError);

      const identityFields = {
        tipo_documento: tipoDocumento,
        numero_documento: numeroDocumento,
        departamento_codigo: String(formData.get("departamento_codigo") ?? ""),
        ciudad_codigo: String(formData.get("ciudad_codigo") ?? ""),
      };

      const payload = isRegister
        ? {
            ...identityFields,
            nombres: String(formData.get("nombres") ?? ""),
            apellidos: String(formData.get("apellidos") ?? ""),
            fecha_nacimiento: String(formData.get("fecha_nacimiento") ?? ""),
            genero: String(formData.get("genero") ?? "") || null,
            profesion_manual: String(formData.get("profesion_manual") ?? "") || null,
            telefono: String(formData.get("telefono") ?? ""),
            email: String(formData.get("email") ?? ""),
            nivel_academico_fk: Number(formData.get("nivel_academico_fk")),
            disponibilidad_fk: Number(formData.get("disponibilidad_fk")),
            referido_por: String(formData.get("referido_por") ?? "").trim() || null,
            observacion_cand: null,
            notas: null,
            cargos: formData.getAll("cargos").map(Number),
            tags: formData.getAll("tags").map(Number),
            profesiones_cuoc: JSON.parse(String(formData.get("profesiones_cuoc") ?? "[]") || "[]"),
          }
        : {
            ...identityFields,
            telefono: String(formData.get("telefono") ?? ""),
            email: String(formData.get("email") ?? ""),
            genero: String(formData.get("genero") ?? "") || null,
            profesion_manual: String(formData.get("profesion_manual") ?? "") || null,
            nivel_academico_fk: Number(formData.get("nivel_academico_fk")),
            disponibilidad_fk: Number(formData.get("disponibilidad_fk")),
            cargos: formData.getAll("cargos").map(Number),
            tags: formData.getAll("tags").map(Number),
            profesiones_cuoc: JSON.parse(String(formData.get("profesiones_cuoc") ?? "[]") || "[]"),
          };

      // Para actualización: subir CV primero (el enlace sigue activo) y luego consumir el enlace con PATCH.
      let response: Response;
      if (isRegister) {
        const registrationForm = new FormData();
        registrationForm.set("payload", JSON.stringify(payload));
        if (cvFile) registrationForm.set("cv", cvFile);
        response = await fetch(`/api/invitations/${token}`, {
          method: "PATCH",
          body: registrationForm,
        });
      } else {
        if (cvFile) {
          const cvForm = new FormData();
          cvForm.set("cv", cvFile);
          const cvResponse = await fetch(`/api/invitations/${token}/cv`, {
            method: "POST",
            body: cvForm,
          });
          const cvResult = (await cvResponse.json().catch(() => ({}))) as { error?: string };
          if (!cvResponse.ok) {
            throw new Error(cvResult.error ?? "No se pudo cargar la hoja de vida");
          }
        }

        response = await fetch(`/api/invitations/${token}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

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
          {isRegister ? "Tu registro fue enviado correctamente." : "Tus datos fueron actualizados correctamente."}
        </FeedbackBanner>
        {cvMessage && <FeedbackBanner tone="error">{cvMessage}</FeedbackBanner>}
        <p className="text-sm text-(--muted)">
          Ya puedes cerrar esta página. Este enlace quedó utilizado y no volverá a funcionar.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submitUpdate} className="space-y-5">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}

      {!isRegister && candidate && (
        <div className="rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) px-3.5 py-3">
          <p className="text-xs font-semibold text-(--muted)">Aspirante</p>
          <p className="mt-0.5 text-sm font-semibold text-(--foreground)">
            {candidate.nombres} {candidate.apellidos}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {isRegister && (
          <>
            <InputsHub id="nombres" label="Nombres" name="nombres" required autoComplete="given-name" />
            <InputsHub id="apellidos" label="Apellidos" name="apellidos" required autoComplete="family-name" />
            <InputsHub id="fecha_nacimiento" label="Fecha de nacimiento" name="fecha_nacimiento" type="date" required />
            <SelectsHub
              id="genero"
              label="Género"
              name="genero"
              options={CANDIDATE_GENDER_OPTIONS}
              placeholder="No especificado"
              defaultValue=""
              helpText="Dato opcional."
            />
          </>
        )}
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
          id="telefono"
          label="Teléfono"
          name="telefono"
          type="tel"
          required
          autoComplete="tel"
          defaultValue={candidate?.telefono}
        />
        {!isRegister && (
          <SelectsHub
            id="genero"
            label="Género"
            name="genero"
            options={CANDIDATE_GENDER_OPTIONS}
            placeholder="No especificado"
            defaultValue={candidate?.genero ?? ""}
            helpText="Dato opcional."
          />
        )}
        <InputsHub
          id="email"
          label="Correo electrónico"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={candidate?.email}
        />
        {isRegister && (
          <InputsHub id="referido_por" label="Referido por" name="referido_por" />
        )}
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
        <div className="sm:col-span-2">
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
        <div className="sm:col-span-2">
          <CheckboxesHub
            id="cargos"
            label="Cargos de interés"
            name="cargos"
            options={cargos}
            defaultValues={candidate?.cargos.map(String) ?? []}
            helpText="Puedes seleccionar varios cargos."
          />
        </div>
        <div className="sm:col-span-2">
          <CheckboxesHub
            id="tags"
            label="Etiquetas"
            name="tags"
            options={tags}
            defaultValues={candidate?.tags.map(String) ?? []}
            helpText="Puedes seleccionar varias etiquetas."
          />
        </div>

        <div className="sm:col-span-2 rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-4">
          {!isRegister && candidate?.has_cv && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-(--foreground)">
                Ya tienes una hoja de vida guardada.
              </p>
              <ButtonsHub
                href={`/api/invitations/${token}/cv`}
                download
                variant="secondary"
                icon="file-text"
              >
                Descargar actual
              </ButtonsHub>
            </div>
          )}
          {!isRegister && candidate && !candidate.has_cv && (
            <p className="mb-3 text-sm text-(--muted)">
              Aún no tienes una hoja de vida cargada.
            </p>
          )}
          <label className="block">
            <span className="ui-field-label">Hoja de vida (opcional)</span>
            <input
              ref={cvInputRef}
              type="file"
              name="cv"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={chooseCv}
              className="ui-field-control mt-1.5"
            />
          </label>
          <p className="mt-2 text-xs text-(--muted)">
            PDF, DOC o DOCX. Máximo 10 MB. {cvHelpText}
          </p>
          {cvFile && <p className="mt-2 text-xs text-(--foreground)">Archivo seleccionado: {cvFile.name}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-(--border) pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-(--muted)">Al guardar, el enlace quedará utilizado.</p>
        <ButtonsHub type="submit" variant="primary" disabled={submitting} className="w-full sm:w-auto">
          {submitting ? "Guardando" : isRegister ? "Enviar registro" : "Guardar mis datos"}
        </ButtonsHub>
      </div>
    </form>
  );
}
