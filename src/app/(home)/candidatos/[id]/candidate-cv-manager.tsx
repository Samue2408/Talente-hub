"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import CvUploadHub from "@/components/cv-upload-hub";
import FeedbackBanner from "@/components/feedback-banner";

type CandidateCvManagerProps = {
  candidateId: number;
  hasCv: boolean;
};

export default function CandidateCvManager({
  candidateId,
  hasCv,
}: CandidateCvManagerProps) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  const busy = uploading || removing;

  return (
    <div className="space-y-3">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {success && <FeedbackBanner tone="success">{success}</FeedbackBanner>}

      <form onSubmit={uploadCv} className="space-y-3">
        <CvUploadHub
          id="candidate-cv-file"
          value={file}
          onChange={setFile}
          label={null}
          disabled={busy}
          helpText={
            hasCv
              ? "Al adjuntarla, reemplazará la hoja de vida actual."
              : "Se guardará al adjuntarla."
          }
        />

        <div className="flex flex-wrap gap-2">
          <ButtonsHub
            type="submit"
            variant="primary"
            disabled={!file || busy}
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
              disabled={busy}
              onClick={removeCv}
            >
              {removing ? "Eliminando…" : "Eliminar"}
            </ButtonsHub>
          )}
        </div>
      </form>
    </div>
  );
}
