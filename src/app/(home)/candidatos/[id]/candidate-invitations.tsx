"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pill, type PillTone } from "@/components/availability-pill";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import SelectsHub from "@/components/selects-hub";
import type { CandidateInvitation, InvitationState } from "@/lib/db/invitations";

type CandidateInvitationsProps = {
  candidateId: number;
  invitations: CandidateInvitation[];
};

const stateLabels: Record<InvitationState, string> = {
  active: "Activo",
  used: "Usado",
  revoked: "Revocado",
  expired: "Vencido",
  inactive: "Desactivado",
  exhausted: "Límite alcanzado",
};

const stateTones: Record<InvitationState, PillTone> = {
  active: "success",
  used: "muted",
  revoked: "muted",
  expired: "warning",
  inactive: "muted",
  exhausted: "warning",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(date);
}

export default function CandidateInvitations({
  candidateId,
  invitations,
}: CandidateInvitationsProps) {
  const router = useRouter();
  const linkInputRef = useRef<HTMLInputElement>(null);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [createdLink, setCreatedLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setSuccess("");
    setCopied(false);

    try {
      const response = await fetch(`/api/candidates/${candidateId}/invitations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInDays: Number(expiresInDays) }),
      });

      const result = (await response.json()) as { error?: string; path?: string };
      if (!response.ok || !result.path) {
        throw new Error(result.error ?? "No se pudo crear el enlace");
      }

      setCreatedLink(`${window.location.origin}${result.path}`);
      setSuccess("Enlace creado. Compártelo con el aspirante.");
      router.refresh();
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Error inesperado al crear el enlace",
      );
    } finally {
      setCreating(false);
    }
  }

  async function copyLink() {
    if (!createdLink) return;

    try {
      await navigator.clipboard.writeText(createdLink);
      setCopied(true);
      return;
    } catch {
      // Fallback para navegadores sin permiso de portapapeles.
    }

    const input = linkInputRef.current;
    if (!input) return;
    input.focus();
    input.select();
    try {
      document.execCommand("copy");
      setCopied(true);
    } catch {
      setError("No se pudo copiar automáticamente. Selecciona el enlace y cópialo.");
    }
  }

  async function revokeInvitation(invitationId: number) {
    if (!window.confirm("¿Revocar este enlace? Dejará de funcionar de inmediato.")) {
      return;
    }

    setRevokingId(invitationId);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/candidates/${candidateId}/invitations/${invitationId}`,
        { method: "DELETE" },
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error ?? "No se pudo revocar el enlace");
      }

      setSuccess("Enlace revocado.");
      router.refresh();
    } catch (revokeError) {
      setError(
        revokeError instanceof Error
          ? revokeError.message
          : "Error inesperado al revocar el enlace",
      );
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {success && <FeedbackBanner tone="success">{success}</FeedbackBanner>}

      {createdLink && (
        <div className="rounded-[var(--control-radius)] border border-(--color-success-border) bg-(--color-success-soft) p-3">
          <p className="text-xs font-semibold text-(--color-success)">Enlace listo</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              ref={linkInputRef}
              readOnly
              value={createdLink}
              aria-label="Enlace de invitación"
              className="ui-field-control mt-0 min-w-0 flex-1 text-xs"
              onFocus={(event) => event.currentTarget.select()}
            />
            <ButtonsHub variant="secondary" onClick={copyLink}>
              {copied ? "Copiado" : "Copiar"}
            </ButtonsHub>
          </div>
          <p className="mt-2 text-xs text-(--color-success)">
            Por seguridad, este enlace no se volverá a mostrar.
          </p>
        </div>
      )}

      <form onSubmit={createInvitation} className="space-y-3">
        <SelectsHub
          id="invitation-expires"
          label="Vigencia del enlace"
          options={[
            { value: "7", label: "7 días" },
            { value: "14", label: "14 días" },
            { value: "30", label: "30 días" },
          ]}
          value={expiresInDays}
          onChange={(event) => setExpiresInDays(event.target.value)}
        />
        <ButtonsHub type="submit" variant="primary" disabled={creating} className="w-full">
          {creating ? "Creando…" : "Crear enlace de actualización"}
        </ButtonsHub>
      </form>

      <div className="border-t border-(--border) pt-3">
        <h3 className="text-xs font-semibold text-(--muted)">Enlaces creados</h3>
        {invitations.length === 0 ? (
          <p className="mt-2 text-sm text-(--muted)">Aún no hay enlaces para este aspirante.</p>
        ) : (
          <ul className="mt-1 divide-y divide-(--border)">
            {invitations.map((invitation) => (
              <li
                key={invitation.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone={stateTones[invitation.estado]}>
                      {stateLabels[invitation.estado]}
                    </Pill>
                    <span className="text-xs text-(--muted)">
                      Vence {formatDate(invitation.expires_at)}
                    </span>
                  </div>
                  {invitation.used_at && (
                    <p className="mt-1 text-xs text-(--muted)">
                      Usado {formatDate(invitation.used_at)}
                    </p>
                  )}
                </div>
                {invitation.estado === "active" && (
                  <ButtonsHub
                    variant="danger"
                    disabled={revokingId === invitation.id}
                    onClick={() => revokeInvitation(invitation.id)}
                  >
                    {revokingId === invitation.id ? "Revocando…" : "Revocar"}
                  </ButtonsHub>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
