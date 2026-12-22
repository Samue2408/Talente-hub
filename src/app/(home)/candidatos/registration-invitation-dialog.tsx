"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import ModalHub from "@/components/modal-hub";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";
import {
  OPEN_INVITATION_DEFAULT_MAX_USOS,
  OPEN_INVITATION_MAX_USOS_MAX,
  OPEN_INVITATION_MAX_USOS_MIN,
} from "@/lib/invitation-limits";

type Props = {
  canAssignOwner: boolean;
  psicologas: SelectHubOption[];
  triggerLabel?: string;
  onCreated?: () => void;
};

type InvitationResponse = {
  token?: string;
  invitation?: { id: number; expires_at: string; propietario_psicologa_fk?: number | null };
  error?: string;
};

type InvitationKind = "unico" | "abierto";

export default function RegistrationInvitationDialog({
  canAssignOwner,
  psicologas,
  triggerLabel = "Enlace de registro",
  onCreated,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<InvitationKind>("unico");
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [openExpires, setOpenExpires] = useState("never");
  const [maxUsos, setMaxUsos] = useState(String(OPEN_INVITATION_DEFAULT_MAX_USOS));
  const [ownerId, setOwnerId] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  const isOpenLink = kind === "abierto";

  async function createInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setCopied(false);

    let parsedMaxUsos: number | null = null;
    if (isOpenLink) {
      parsedMaxUsos = Number(maxUsos);
      if (
        !Number.isInteger(parsedMaxUsos) ||
        parsedMaxUsos < OPEN_INVITATION_MAX_USOS_MIN ||
        parsedMaxUsos > OPEN_INVITATION_MAX_USOS_MAX
      ) {
        setError(
          `El límite de registros debe ser un número entero entre ${OPEN_INVITATION_MAX_USOS_MIN} y ${OPEN_INVITATION_MAX_USOS_MAX}.`,
        );
        return;
      }
    }

    setCreating(true);
    try {
      const ownerPayload = canAssignOwner
        ? { propietario_psicologa_fk: ownerId ? Number(ownerId) : null }
        : {};

      const response = await fetch(
        isOpenLink ? "/api/open-invitations" : "/api/invitations",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            isOpenLink
              ? {
                  maxUsos: parsedMaxUsos,
                  expiresInDays: openExpires === "never" ? null : Number(openExpires),
                  ...ownerPayload,
                }
              : {
                  expiresInDays: Number(expiresInDays),
                  ...ownerPayload,
                },
          ),
        },
      );
      const result = (await response.json()) as InvitationResponse;
      if (!response.ok || !result.token) {
        throw new Error(result.error ?? "No se pudo crear la invitación");
      }
      const url = `${window.location.origin}/invitacion/${result.token}`;
      setLink(url);
      router.refresh();
      onCreated?.();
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

  function changeKind(nextKind: InvitationKind) {
    setKind(nextKind);
    setError("");
    setLink("");
    setCopied(false);
  }

  function close() {
    if (creating) return;
    setOpen(false);
    setKind("unico");
    setError("");
    setLink("");
    setCopied(false);
    setOwnerId("");
    setExpiresInDays("7");
    setOpenExpires("never");
    setMaxUsos(String(OPEN_INVITATION_DEFAULT_MAX_USOS));
  }

  return (
    <>
      <ButtonsHub variant="secondary" icon="mail" onClick={() => setOpen(true)}>
        {triggerLabel}
      </ButtonsHub>
      <ModalHub
        open={open}
        onClose={close}
        title="Enlace de registro"
        description="Crea un enlace de un solo uso o un enlace abierto reutilizable para que nuevos aspirantes completen su registro."
        size="md"
      >
        <div className="space-y-4">
          {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}

          {link ? (
            <div className="space-y-3 rounded-(--control-radius) border border-(--border) bg-(--surface-muted) p-3">
              <p className="text-sm font-medium text-(--foreground)">
                {isOpenLink
                  ? "Enlace abierto generado (cópialo ahora):"
                  : "Enlace generado (cópialo ahora):"}
              </p>
              <input
                readOnly
                value={link}
                aria-label="Enlace de registro generado"
                className="ui-field-control w-full text-xs"
                onFocus={(e) => e.currentTarget.select()}
              />
              {isOpenLink && (
                <p className="text-xs text-(--muted)">
                  Este enlace no se podrá volver a mostrar. Si lo pierdes, podrás regenerarlo
                  desde Invitaciones; el enlace anterior dejará de funcionar.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <ButtonsHub variant="secondary" onClick={copyLink}>
                  {copied ? "Copiado" : "Copiar enlace"}
                </ButtonsHub>
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center justify-center rounded-[var(--control-radius)] border border-transparent px-3.5 py-2 text-sm font-semibold text-(--color-primary) hover:bg-(--brand-soft)"
                >
                  Abrir
                </a>
                <ButtonsHub variant="ghost" onClick={close}>
                  Cerrar
                </ButtonsHub>
              </div>
            </div>
          ) : (
            <form onSubmit={createInvitation} className="space-y-4">
              <fieldset>
                <legend className="ui-field-label">Tipo de enlace</legend>
                <div className="mt-1.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-[var(--control-radius)] border p-3 transition-colors ${
                      kind === "unico"
                        ? "border-(--color-tertiary) bg-(--brand-soft)"
                        : "border-(--border) bg-(--surface) hover:bg-(--surface-muted)"
                    }`}
                  >
                    <input
                      type="radio"
                      name="invitation-kind"
                      value="unico"
                      checked={kind === "unico"}
                      onChange={() => changeKind("unico")}
                      className="mt-0.5 size-4 shrink-0 accent-(--color-tertiary)"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-(--foreground)">
                        Un solo uso
                      </span>
                      <span className="mt-0.5 block text-xs text-(--muted)">
                        Se invalida después de que el aspirante lo envíe.
                      </span>
                    </span>
                  </label>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-[var(--control-radius)] border p-3 transition-colors ${
                      kind === "abierto"
                        ? "border-(--color-tertiary) bg-(--brand-soft)"
                        : "border-(--border) bg-(--surface) hover:bg-(--surface-muted)"
                    }`}
                  >
                    <input
                      type="radio"
                      name="invitation-kind"
                      value="abierto"
                      checked={kind === "abierto"}
                      onChange={() => changeKind("abierto")}
                      className="mt-0.5 size-4 shrink-0 accent-(--color-tertiary)"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-(--foreground)">
                        Enlace abierto
                      </span>
                      <span className="mt-0.5 block text-xs text-(--muted)">
                        Varios aspirantes pueden registrarse mientras esté activo.
                      </span>
                    </span>
                  </label>
                </div>
              </fieldset>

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
                <p className="text-sm text-(--muted)">
                  {isOpenLink
                    ? "Los aspirantes que se registren con este enlace quedarán asignados a tu cuenta."
                    : "El aspirante quedará asignado a tu cuenta cuando complete el registro."}
                </p>
              )}

              {isOpenLink ? (
                <>
                  <InputsHub
                    id="open-invitation-max-usos"
                    label="Límite de registros"
                    name="maxUsos"
                    type="number"
                    min={OPEN_INVITATION_MAX_USOS_MIN}
                    max={OPEN_INVITATION_MAX_USOS_MAX}
                    step={1}
                    required
                    value={maxUsos}
                    onChange={(e) => setMaxUsos(e.target.value)}
                  />
                  <p className="-mt-2 text-xs text-(--muted)">
                    Cada registro exitoso descuenta un cupo. Al alcanzar el límite, el enlace
                    dejará de aceptar registros hasta que amplíes su límite.
                  </p>
                  <label className="block">
                    <span className="ui-field-label">Vigencia</span>
                    <select
                      className="ui-field-control mt-1.5"
                      value={openExpires}
                      onChange={(e) => setOpenExpires(e.target.value)}
                    >
                      <option value="never">Sin vencimiento</option>
                      <option value="7">7 días</option>
                      <option value="14">14 días</option>
                      <option value="30">30 días</option>
                    </select>
                  </label>
                  <p className="text-xs text-(--muted)">
                    Podrás desactivarlo, reactivarlo o regenerarlo desde Invitaciones.
                  </p>
                </>
              ) : (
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
              )}

              <div className="flex justify-end gap-2">
                <ButtonsHub variant="ghost" onClick={close}>
                  Cancelar
                </ButtonsHub>
                <ButtonsHub type="submit" variant="primary" disabled={creating}>
                  {creating ? "Generando…" : "Generar enlace"}
                </ButtonsHub>
              </div>
            </form>
          )}
        </div>
      </ModalHub>
    </>
  );
}
