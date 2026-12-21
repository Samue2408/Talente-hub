"use client";

import { ChangeEvent, FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";

const CV_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type CandidateCvManagerProps = {
  candidateId: number;
  hasCv: boolean;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function CandidateCvManager({
  candidateId,
  hasCv,
}: CandidateCvManagerProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    setError("");
    setSuccess("");
    setFile(event.target.files?.[0] ?? null);
  }

  async function uploadCv(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Selecciona un archivo antes de adjuntarlo.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch(`/api/candidates/${candidateId}/cv`, {
        method: "POST",
        body,
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudo adjuntar la hoja de vida");
      }

      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setSuccess(hasCv ? "Hoja de vida reemplazada." : "Hoja de vida adjuntada.");
      router.refresh();
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Error inesperado al adjuntar la hoja de vida",
      );
    } finally {
      setUploading(false);
    }
  }

  async function removeCv() {
    if (!window.confirm("¿Eliminar la hoja de vida adjunta?")) return;

    setRemoving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/candidates/${candidateId}/cv`, {
        method: "DELETE",
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudo eliminar la hoja de vida");
      }

      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      setSuccess("Hoja de vida eliminada.");
      router.refresh();
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : "Error inesperado al eliminar la hoja de vida",
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-3">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {success && <FeedbackBanner tone="success">{success}</FeedbackBanner>}

      <form onSubmit={uploadCv} className="space-y-3">
        <input
          ref={inputRef}
          id="candidate-cv-file"
          type="file"
          accept={CV_ACCEPT}
          onChange={chooseFile}
          className="sr-only"
          tabIndex={-1}
        />

        <div className="flex flex-wrap items-center gap-2">
          <ButtonsHub
            variant="secondary"
            icon="file-text"
            onClick={() => inputRef.current?.click()}
          >
            Seleccionar archivo
          </ButtonsHub>
          <p
            className="min-w-0 break-words text-sm text-(--muted)"
            aria-live="polite"
          >
            {file
              ? `${file.name} · ${formatFileSize(file.size)}`
              : "Ningún archivo seleccionado"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ButtonsHub
            type="submit"
            variant="primary"
            disabled={!file || uploading || removing}
          >
            {uploading
              ? "Guardando…"
              : hasCv
                ? "Reemplazar hoja de vida"
                : "Adjuntar hoja de vida"}
          </ButtonsHub>
          {hasCv && (
            <ButtonsHub
              variant="danger"
              disabled={removing || uploading}
              onClick={removeCv}
            >
              {removing ? "Eliminando…" : "Eliminar"}
            </ButtonsHub>
          )}
        </div>

        <p className="text-xs text-(--muted)">
          Súbela sin certificados y procura que tenga máximo 2 páginas.
        </p>
        <p className="text-xs text-(--muted)">
          PDF, DOC o DOCX · máximo 10 MB. El archivo se guarda de forma privada.
        </p>
      </form>
    </div>
  );
}
