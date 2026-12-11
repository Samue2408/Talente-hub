"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import ModalHub from "@/components/modal-hub";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";

type Props = {
  canAssignOwner: boolean;
  psicologas: SelectHubOption[];
};

type InvitationResponse = {
  token?: string;
  invitation?: { id: number; expires_at: string; propietario_psicologa_fk?: number | null };
  error?: string;
};

export default function RegistrationInvitationDialog({ canAssignOwner, psicologas }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [ownerId, setOwnerId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setError("");
    setCopied(false);
    try {
      const response = await fetch("/api/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expiresInDays: Number(expiresInDays),
          ...(canAssignOwner ? { propietario_psicologa_fk: ownerId ? Number(ownerId) : null } : {}),
        }),
      });
      const result = (await response.json()) as InvitationResponse;
      if (!response.ok || !result.token) {
        throw new Error(result.error ?? "No se pudo crear la invitación");
      }
      const url = `${window.location.origin}/invitacion/${result.token}`;
      setLink(url);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error inesperado");
    } finally {
      setCreating(false);
    }
  }

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function close() {
    setOpen(false);
    setError("");
    setLink("");
    setCopied(false);
    setOwnerId("");
    setExpiresInDays("7");
  }

  return (
    <>
      <ButtonsHub variant="secondary" icon="mail" onClick={() => setOpen(true)}>
        Enlace de registro
      </ButtonsHub>
      <ModalHub open={open} onClose={close} title="Enlace de registro" description="Crea un enlace para que un nuevo aspirante complete su registro." size="md">
        <div className="space-y-4">
          {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
          <form onSubmit={createInvitation} className="space-y-4">
            {canAssignOwner && (
              <SelectsHub
                id="registration-owner"
                label="Psicóloga propietaria"
                name="propietario_psicologa_fk"
                value={ownerId}
                options={[{ value: "", label: "Sin asignar" }, ...psicologas]}
                onChange={(e) => setOwnerId(e.target.value)}
                placeholder="Sin asignar"
              />
            )}
            {!canAssignOwner && (
              <p className="text-sm text-(--muted)">El aspirante quedará asignado a tu cuenta cuando complete el registro.</p>
            )}
            <label className="block">
              <span className="ui-field-label">Vigencia</span>
              <select
                className="ui-field-control mt-1.5"
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
              >
                <option value="7">7 días</option>
                <option value="14">14 días</option>
                <option value="30">30 días</option>
              </select>
            </label>
            <div className="flex justify-end">
              <ButtonsHub type="submit" variant="primary" disabled={creating}>
                {creating ? "Generando..." : "Generar enlace"}
              </ButtonsHub>
            </div>
          </form>

          {link && (
            <div className="space-y-3 rounded-(--control-radius) border border-(--border) bg-(--surface-muted) p-3">
              <p className="text-sm font-medium text-(--foreground)">Enlace generado (cópialo ahora):</p>
              <input readOnly value={link} className="ui-field-control w-full text-xs" onFocus={(e) => e.currentTarget.select()} />
              <div className="flex flex-wrap gap-2">
                <ButtonsHub variant="secondary" onClick={copyLink}>{copied ? "Copiado" : "Copiar enlace"}</ButtonsHub>
                <a href={link} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-[var(--control-radius)] border border-transparent px-3.5 py-2 text-sm font-semibold text-(--color-primary) hover:bg-(--brand-soft)">Abrir</a>
              </div>
            </div>
          )}
        </div>
      </ModalHub>
    </>
  );
}
