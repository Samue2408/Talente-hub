"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  CV_ACCEPT_ATTRIBUTE,
  CV_MAX_BYTES,
  cvFileSizeLabel,
  resolveCvFormat,
} from "@/lib/storage/cv-format";
import ButtonsHub from "./buttons-hub";
import IconsByName from "./iconsByName";

/** Consejo fijo del producto para toda carga de hoja de vida. */
export const CV_USAGE_GUIDANCE =
  "Súbela sin certificados y procura que tenga máximo 2 páginas.";

type CvUploadHubProps = {
  id: string;
  name?: string;
  value: File | null;
  onChange: (file: File | null) => void;
  /** `null` oculta la etiqueta visible (el input conserva su nombre accesible). */
  label?: string | null;
  /** Hoja de vida ya guardada en el registro, con descarga opcional. */
  existing?: {
    text?: string;
    downloadHref?: string;
    downloadText?: string;
  } | null;
  /** Qué ocurre con el archivo al guardar el formulario. */
  helpText?: string;
  disabled?: boolean;
};

function fileMeta(file: File): string {
  const dotIndex = file.name.lastIndexOf(".");
  const extension = dotIndex > 0 ? file.name.slice(dotIndex + 1).toUpperCase() : "";
  const size = cvFileSizeLabel(file.size);
  return extension ? `${extension} · ${size}` : size;
}

/**
 * Campo de carga de hoja de vida: estado actual, archivo elegido y acción de
 * selección en una sola fila, con validación de formato y tamaño igual a la
 * del servidor.
 */
export default function CvUploadHub({
  id,
  name,
  value,
  onChange,
  label = "Hoja de vida (opcional)",
  existing = null,
  helpText,
  disabled = false,
}: CvUploadHubProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const guidanceId = `${id}-guidance`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy =
    [guidanceId, helpText ? helpId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  // El input es no controlado: se vacía cuando el padre descarta el archivo
  // (p. ej. después de adjuntarlo con éxito).
  useEffect(() => {
    if (!value && inputRef.current) inputRef.current.value = "";
  }, [value]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setError("");

    if (!file) {
      onChange(null);
      return;
    }

    if (!resolveCvFormat(file)) {
      event.target.value = "";
      setError("Formato no permitido. Adjunta un archivo PDF, DOC o DOCX.");
      onChange(null);
      return;
    }

    if (file.size > CV_MAX_BYTES) {
      event.target.value = "";
      setError("La hoja de vida supera el límite de 10 MB.");
      onChange(null);
      return;
    }

    onChange(file);
  }

  function clearFile() {
    if (inputRef.current) inputRef.current.value = "";
    setError("");
    onChange(null);
  }

  const selected = value !== null;

  return (
    <div className="@container min-w-0">
      {label !== null && (
        <label htmlFor={id} className="ui-field-label">
          {label}
        </label>
      )}

      {existing && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-[var(--control-radius)] border border-(--color-success-border) bg-(--color-success-soft) px-3 py-2">
          <p className="flex min-w-0 items-center gap-2 text-sm font-medium text-(--color-success)">
            <IconsByName
              name="file-text"
              size={16}
              strokeWidth={2.2}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0">{existing.text ?? "Ya hay una hoja de vida cargada"}</span>
          </p>
          {existing.downloadHref && (
            <ButtonsHub
              href={existing.downloadHref}
              download
              variant="secondary"
              icon="file-text"
            >
              {existing.downloadText ?? "Descargar actual"}
            </ButtonsHub>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        name={name}
        type="file"
        accept={CV_ACCEPT_ATTRIBUTE}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
        aria-label={label === null ? "Hoja de vida" : undefined}
        aria-describedby={describedBy}
        aria-invalid={Boolean(error)}
        onChange={handleFileChange}
      />

      <div
        className={`mt-2 flex flex-wrap items-center gap-3 rounded-[var(--control-radius)] border px-3 py-2.5 transition-colors duration-150 ${
          error
            ? "border-(--color-danger-border) bg-(--color-danger-soft)"
            : selected
              ? "border-(--brand) bg-(--brand-soft)"
              : "border-(--border) bg-(--surface-muted)"
        }`}
      >
        <div className="flex min-w-0 grow shrink basis-full items-center gap-3 @md:basis-0">
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-[var(--control-radius)] bg-(--brand) text-(--brand-ink)"
          >
            <IconsByName name="file-text" size={20} strokeWidth={2.2} />
          </span>

          <div className="min-w-0 grow shrink">
            <p className="truncate text-sm font-semibold text-(--foreground)" aria-live="polite">
              {value ? value.name : "Ningún archivo seleccionado"}
            </p>
            <p className="text-xs text-(--muted)">
              {value ? fileMeta(value) : "PDF, DOC o DOCX · hasta 10 MB"}
            </p>
          </div>
        </div>

        <ButtonsHub
          variant="secondary"
          icon="file-text"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          {value ? "Cambiar archivo" : "Seleccionar archivo"}
        </ButtonsHub>

        {value && (
          <ButtonsHub variant="ghost" icon="trash" onClick={clearFile} disabled={disabled}>
            Quitar
          </ButtonsHub>
        )}
      </div>

      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs text-(--color-danger)">
          {error}
        </p>
      )}
      <p id={guidanceId} className="mt-1.5 text-xs text-(--muted)">
        {CV_USAGE_GUIDANCE}
      </p>
      {helpText && (
        <p id={helpId} className="mt-1.5 text-xs text-(--muted)">
          {helpText}
        </p>
      )}
    </div>
  );
}
