"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import { Pill, type PillTone } from "@/components/availability-pill";
import DataTable, { type DataTableColumn } from "@/components/data-table";
import InputsHub from "@/components/inputs-hub";
import ModalHub from "@/components/modal-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SelectsHub, { type SelectHubOption } from "@/components/selects-hub";
import SurfaceCard from "@/components/surface-card";
import TableFilterSelect from "@/components/table-filter-select";
import {
  OPEN_INVITATION_MAX_USOS_MAX,
  OPEN_INVITATION_MAX_USOS_MIN,
} from "@/lib/invitation-limits";
import type {
  AdminInvitationListItem,
  InvitationState,
} from "@/lib/db/invitations";
import RegistrationInvitationDialog from "../candidatos/registration-invitation-dialog";

type ApiError = { error?: string };

type InvitationsAdminProps = {
  isSuperAdmin: boolean;
  psicologas: SelectHubOption[];
};

const OPEN_REGISTER_TYPE = "RegistroAbierto";

const stateLabels: Record<InvitationState, string> = {
  active: "Activa",
  used: "Usada",
  revoked: "Revocada",
  expired: "Vencida",
  inactive: "Desactivada",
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

function invitationTypeLabel(type: string): string {
  if (type === OPEN_REGISTER_TYPE) return "Registro abierto";
  if (type === "Invitacion") return "Registro único";
  return "Actualización";
}

function parseDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    return new Date(`${value.replace(" ", "T")}Z`);
  }
  return new Date(value);
}

function formatDate(value: string): string {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(date);
}

export default function InvitationsAdmin({
  isSuperAdmin,
  psicologas,
}: InvitationsAdminProps) {
  const [invitations, setInvitations] = useState<AdminInvitationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [stateFilter, setStateFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");

  const [reissueTarget, setReissueTarget] = useState<AdminInvitationListItem | null>(null);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [reissuing, setReissuing] = useState(false);

  const [activateTarget, setActivateTarget] = useState<AdminInvitationListItem | null>(null);
  const [activationMaxUsos, setActivationMaxUsos] = useState("10");
  const [activationExpires, setActivationExpires] = useState("never");
  const [activating, setActivating] = useState(false);

  const [regenerateTarget, setRegenerateTarget] = useState<AdminInvitationListItem | null>(null);
  const [regenerating, setRegenerating] = useState(false);

  const [registrationsTarget, setRegistrationsTarget] = useState<AdminInvitationListItem | null>(
    null,
  );
  const [rowBusyId, setRowBusyId] = useState<number | null>(null);
  const [modalError, setModalError] = useState("");
  const [createdLink, setCreatedLink] = useState("");
  const [copied, setCopied] = useState(false);
  const linkInputRef = useRef<HTMLInputElement>(null);

  const loadInvitations = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const response = await fetch("/api/admin/invitations", { cache: "no-store" });
      const data = (await response.json()) as {
        invitations?: AdminInvitationListItem[];
      } & ApiError;
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudieron cargar las invitaciones");
      }
      setInvitations(data.invitations ?? []);
    } catch (error) {
      setListError(
        error instanceof Error ? error.message : "Error inesperado al cargar invitaciones",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvitations();
  }, [loadInvitations]);

  const ownerOptions = useMemo(() => {
    const namesById = new Map<number, string>();
    for (const invitation of invitations) {
      if (invitation.propietario_psicologa_fk !== null) {
        namesById.set(
          invitation.propietario_psicologa_fk,
          invitation.propietario_nombre ??
            `Psicóloga #${invitation.propietario_psicologa_fk}`,
        );
      }
    }
    return [...namesById.entries()]
      .sort(([, left], [, right]) => left.localeCompare(right, "es"))
      .map(([id, label]) => ({ value: String(id), label }));
  }, [invitations]);

  const filteredInvitations = useMemo(
    () =>
      invitations.filter((invitation) => {
        if (stateFilter && invitation.estado !== stateFilter) return false;
        if (typeFilter && invitation.tipo !== typeFilter) return false;
        if (ownerFilter === "unassigned" && invitation.propietario_psicologa_fk !== null) {
          return false;
        }
        if (
          ownerFilter &&
          ownerFilter !== "unassigned" &&
          String(invitation.propietario_psicologa_fk) !== ownerFilter
        ) {
          return false;
        }
        return true;
      }),
    [invitations, ownerFilter, stateFilter, typeFilter],
  );

  const activeFilterCount = [stateFilter, typeFilter, ownerFilter].filter(Boolean).length;
  const clearFilters = () => {
    setStateFilter("");
    setTypeFilter("");
    setOwnerFilter("");
  };

  function resetModal() {
    setReissueTarget(null);
    setActivateTarget(null);
    setRegenerateTarget(null);
    setRegistrationsTarget(null);
    setModalError("");
    setCreatedLink("");
    setCopied(false);
  }

  function closeModal() {
    if (reissuing || activating || regenerating) return;
    resetModal();
  }

  function openReissue(invitation: AdminInvitationListItem) {
    resetModal();
    setExpiresInDays("7");
    setReissueTarget(invitation);
  }

  function openActivate(invitation: AdminInvitationListItem) {
    resetModal();
    const suggested =
      invitation.estado === "exhausted"
        ? invitation.usos + 10
        : Math.max(invitation.max_usos ?? 10, invitation.usos + 1);
    setActivationMaxUsos(String(Math.min(suggested, OPEN_INVITATION_MAX_USOS_MAX)));
    setActivationExpires(invitation.sin_vencimiento ? "never" : "7");
    setActivateTarget(invitation);
  }

  function openRegenerate(invitation: AdminInvitationListItem) {
    resetModal();
    setRegenerateTarget(invitation);
  }

  function openRegistrations(invitation: AdminInvitationListItem) {
    resetModal();
    setRegistrationsTarget(invitation);
  }

  async function deactivateInvitation(invitation: AdminInvitationListItem) {
    setRowBusyId(invitation.id);
    setActionError("");
    try {
      const response = await fetch(`/api/open-invitations/${invitation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "deactivate" }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo desactivar el enlace");
      }
      await loadInvitations();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Error inesperado al desactivar el enlace",
      );
    } finally {
      setRowBusyId(null);
    }
  }

  async function activateInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activateTarget) return;

    const max = Number(activationMaxUsos);
    if (
      !Number.isInteger(max) ||
      max < OPEN_INVITATION_MAX_USOS_MIN ||
      max > OPEN_INVITATION_MAX_USOS_MAX
    ) {
      setModalError(
        `El límite debe ser un número entero entre ${OPEN_INVITATION_MAX_USOS_MIN} y ${OPEN_INVITATION_MAX_USOS_MAX}.`,
      );
      return;
    }
    if (max <= activateTarget.usos) {
      setModalError(
        `El límite debe ser mayor que los registros ya realizados (${activateTarget.usos}).`,
      );
      return;
    }

    setActivating(true);
    setModalError("");
    try {
      const response = await fetch(`/api/open-invitations/${activateTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "activate",
          maxUsos: max,
          expiresInDays: activationExpires === "never" ? null : Number(activationExpires),
        }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) {
        throw new Error(data.error ?? "No se pudo activar el enlace");
      }
      resetModal();
      await loadInvitations();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Error inesperado al activar el enlace",
      );
    } finally {
      setActivating(false);
    }
  }

  async function regenerateInvitation() {
    if (!regenerateTarget) return;

    setRegenerating(true);
    setModalError("");
    setCreatedLink("");
    setCopied(false);
    try {
      const response = await fetch(`/api/open-invitations/${regenerateTarget.id}`, {
        method: "POST",
      });
      const data = (await response.json()) as { token?: string } & ApiError;
      if (!response.ok || !data.token) {
        throw new Error(data.error ?? "No se pudo regenerar el enlace");
      }
      setCreatedLink(`${window.location.origin}/invitacion/${data.token}`);
      await loadInvitations();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Error inesperado al regenerar el enlace",
      );
    } finally {
      setRegenerating(false);
    }
  }

  async function reissueInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reissueTarget) return;

    setReissuing(true);
    setModalError("");
    setCreatedLink("");
    setCopied(false);
    try {
      const response = await fetch(`/api/admin/invitations/${reissueTarget.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expiresInDays: Number(expiresInDays) }),
      });
      const data = (await response.json()) as { token?: string } & ApiError;
      if (!response.ok || !data.token) {
        throw new Error(data.error ?? "No se pudo reemitir el enlace");
      }
      setCreatedLink(`${window.location.origin}/invitacion/${data.token}`);
      await loadInvitations();
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Error inesperado al reemitir",
      );
    } finally {
      setReissuing(false);
    }
  }

  async function copyLink() {
    if (!createdLink) return;

    try {
      await navigator.clipboard.writeText(createdLink);
      setCopied(true);
      return;
    } catch {
      const input = linkInputRef.current;
      if (!input) {
        setModalError("No se pudo copiar. Selecciona el enlace y cópialo.");
        return;
      }
      input.focus();
      input.select();
      try {
        if (!document.execCommand("copy")) {
          throw new Error("copy_failed");
        }
        setCopied(true);
      } catch {
        setModalError("No se pudo copiar. Selecciona el enlace y cópialo.");
      }
    }
  }

  const filters = (
    <div
      id="admin-invitations-filters"
      hidden={!filtersOpen}
      className={`min-w-0 rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-3 sm:p-4 ${
        filtersOpen
          ? "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          : "hidden"
      }`}
    >
      <TableFilterSelect
        id="admin-invitations-state"
        label="Filtrar por estado"
        allLabel="Estado: todos"
        value={stateFilter}
        options={[
          { value: "active", label: "Activas" },
          { value: "inactive", label: "Desactivadas" },
          { value: "exhausted", label: "Límite alcanzado" },
          { value: "expired", label: "Vencidas" },
          { value: "used", label: "Usadas" },
          { value: "revoked", label: "Revocadas" },
        ]}
        onChange={setStateFilter}
        fullWidth
      />
      <TableFilterSelect
        id="admin-invitations-type"
        label="Filtrar por tipo"
        allLabel="Tipo: todos"
        value={typeFilter}
        options={[
          { value: "Invitacion", label: "Registro único" },
          { value: "RegistroAbierto", label: "Registro abierto" },
          { value: "Actualizacion", label: "Actualización" },
        ]}
        onChange={setTypeFilter}
        fullWidth
      />
      <TableFilterSelect
        id="admin-invitations-owner"
        label="Filtrar por psicóloga"
        allLabel="Psicóloga: todas"
        value={ownerFilter}
        options={[
          { value: "unassigned", label: "Sin asignar" },
          ...ownerOptions,
        ]}
        onChange={setOwnerFilter}
        fullWidth
      />
      {activeFilterCount > 0 && (
        <ButtonsHub variant="ghost" onClick={clearFilters} className="justify-self-start">
          Limpiar
        </ButtonsHub>
      )}
    </div>
  );

  const filterToggle = (
    <ButtonsHub
      variant="secondary"
      icon="list-filter"
      onClick={() => setFiltersOpen((current) => !current)}
      ariaExpanded={filtersOpen}
      ariaControls="admin-invitations-filters"
    >
      Filtros
      {activeFilterCount > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-(--brand-soft) px-1.5 text-xs text-(--brand-ink)">
          {activeFilterCount}
        </span>
      )}
    </ButtonsHub>
  );

  const columns: DataTableColumn<AdminInvitationListItem>[] = [
    {
      id: "type",
      header: "Tipo",
      render: (invitation) => (
        <span className="flex flex-col">
          <span>{invitationTypeLabel(invitation.tipo)}</span>
          <span className="text-xs text-(--muted)">#{invitation.id}</span>
        </span>
      ),
      sortLabel: "Tipo",
      sortValue: (invitation) => invitation.tipo,
    },
    {
      id: "candidate",
      header: "Aspirante",
      render: (invitation) =>
        invitation.tipo === OPEN_REGISTER_TYPE ? (
          <span className="flex flex-col">
            <span>Varios aspirantes</span>
            <span className="text-xs text-(--muted)">Enlace reutilizable</span>
          </span>
        ) : invitation.candidato_nombre ? (
          <span className="flex flex-col">
            <span className="font-medium">{invitation.candidato_nombre}</span>
            <span className="text-xs text-(--muted)">{invitation.candidato_email}</span>
          </span>
        ) : (
          <span className="text-(--muted)">Pendiente de registro</span>
        ),
      sortLabel: "Aspirante",
      sortValue: (invitation) => invitation.candidato_nombre,
    },
    {
      id: "owner",
      header: "Psicóloga",
      render: (invitation) =>
        invitation.propietario_psicologa_fk === null ? (
          <span className="text-(--muted)">Sin asignar</span>
        ) : (
          invitation.propietario_nombre ??
          `Psicóloga #${invitation.propietario_psicologa_fk}`
        ),
      sortLabel: "Psicóloga",
      sortValue: (invitation) =>
        invitation.propietario_nombre ??
        (invitation.propietario_psicologa_fk === null
          ? "Sin asignar"
          : `Psicóloga #${invitation.propietario_psicologa_fk}`),
    },
    {
      id: "creator",
      header: "Creada por",
      render: (invitation) =>
        invitation.creado_por_nombre ?? (
          <span className="text-(--muted)">No registrado</span>
        ),
      sortLabel: "Creada por",
      sortValue: (invitation) => invitation.creado_por_nombre,
    },
    {
      id: "state",
      header: "Estado",
      render: (invitation) => (
        <Pill tone={stateTones[invitation.estado]}>
          {stateLabels[invitation.estado]}
        </Pill>
      ),
      sortLabel: "Estado",
      sortValue: (invitation) => invitation.estado,
    },
    {
      id: "usages",
      header: "Usos",
      render: (invitation) =>
        invitation.tipo === OPEN_REGISTER_TYPE ? (
          <span className="text-sm tabular-nums">
            {invitation.usos} / {invitation.max_usos ?? "—"}
          </span>
        ) : (
          <span className="text-(--muted)">—</span>
        ),
      sortLabel: "Usos",
      sortValue: (invitation) => invitation.usos,
    },
    {
      id: "expiry",
      header: "Vigencia",
      render: (invitation) => (
        <span className="flex flex-col text-sm">
          <span>
            {invitation.sin_vencimiento
              ? "Sin vencimiento"
              : `Vence ${formatDate(invitation.expires_at)}`}
          </span>
          {invitation.used_at && (
            <span className="text-xs text-(--muted)">
              Usada {formatDate(invitation.used_at)}
            </span>
          )}
        </span>
      ),
      sortLabel: "Vigencia",
      sortValue: (invitation) =>
        invitation.sin_vencimiento ? "9999" : invitation.expires_at,
    },
  ];

  function renderCreatedLink(successMessage: string) {
    return (
      <div className="space-y-3">
        <FeedbackBanner tone="success">{successMessage}</FeedbackBanner>
        <input
          ref={linkInputRef}
          readOnly
          value={createdLink}
          aria-label="Enlace nuevo de invitación"
          className="ui-field-control mt-0 w-full text-xs"
          onFocus={(event) => event.currentTarget.select()}
        />
        <p className="text-xs text-(--muted)">
          Cópialo ahora; no se podrá recuperar después.
        </p>
        <div className="flex justify-end gap-2">
          <ButtonsHub variant="ghost" onClick={closeModal}>
            Cerrar
          </ButtonsHub>
          <ButtonsHub variant="secondary" onClick={copyLink}>
            {copied ? "Copiado" : "Copiar enlace"}
          </ButtonsHub>
        </div>
      </div>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        title="Invitaciones"
        description={
          isSuperAdmin
            ? "Consulta y gestiona los enlaces de registro y actualización del equipo."
            : "Gestiona tus enlaces de registro y actualización."
        }
        actions={
          <RegistrationInvitationDialog
            canAssignOwner={isSuperAdmin}
            psicologas={psicologas}
            triggerLabel="Nuevo enlace"
            onCreated={() => void loadInvitations()}
          />
        }
      />

      {actionError && <FeedbackBanner tone="error">{actionError}</FeedbackBanner>}

      <SurfaceCard
        title="Historial de invitaciones"
        description={
          loading
            ? "Cargando invitaciones…"
            : `${invitations.length} ${
                invitations.length === 1 ? "invitación" : "invitaciones"
              }`
        }
        padded={false}
      >
        <DataTable
          rows={filteredInvitations}
          columns={columns}
          getRowId={(invitation) => invitation.id}
          getSearchText={(invitation) =>
            [
              invitation.id,
              invitationTypeLabel(invitation.tipo),
              invitation.candidato_nombre ?? "",
              invitation.candidato_email ?? "",
              invitation.propietario_nombre ??
                (invitation.propietario_psicologa_fk === null
                  ? "Sin asignar"
                  : `Psicóloga #${invitation.propietario_psicologa_fk}`),
              invitation.creado_por_nombre ?? "",
              stateLabels[invitation.estado],
              ...invitation.registrados.map(
                (registration) => `${registration.nombre} ${registration.email ?? ""}`,
              ),
            ].join(" ")
          }
          searchId="admin-invitations-search"
          searchPlaceholder="Buscar invitación…"
          filters={filters}
          toolbarActions={filterToggle}
          resetPageKey={`${stateFilter}|${typeFilter}|${ownerFilter}`}
          pageSize={10}
          loading={loading}
          error={listError || undefined}
          emptyTitle="No hay invitaciones para mostrar."
          emptyDescription="Los enlaces de registro y actualización aparecerán aquí."
          noResultsTitle="No se encontraron invitaciones con esos filtros."
          actionsHeader="Acción"
          renderActions={(invitation) => {
            if (invitation.tipo === OPEN_REGISTER_TYPE) {
              const busy = rowBusyId === invitation.id;
              return (
                <div className="flex flex-wrap items-center gap-2">
                  {invitation.estado === "active" ? (
                    <ButtonsHub
                      variant="secondary"
                      icon="pause"
                      ariaLabel={`Desactivar enlace abierto ${invitation.id}`}
                      disabled={busy}
                      onClick={() => void deactivateInvitation(invitation)}
                    >
                      Desactivar
                    </ButtonsHub>
                  ) : (
                    <ButtonsHub
                      variant="secondary"
                      icon="play"
                      ariaLabel={`Activar enlace abierto ${invitation.id}`}
                      onClick={() => openActivate(invitation)}
                    >
                      {invitation.estado === "exhausted" ? "Ampliar límite" : "Activar"}
                    </ButtonsHub>
                  )}
                  <ButtonsHub
                    variant="ghost"
                    icon="users"
                    ariaLabel={`Ver registrados del enlace abierto ${invitation.id}`}
                    onClick={() => openRegistrations(invitation)}
                  >
                    Registrados
                  </ButtonsHub>
                  <ButtonsHub
                    variant="ghost"
                    icon="refresh-cw"
                    ariaLabel={`Regenerar enlace abierto ${invitation.id}`}
                    title="Generar un enlace nuevo; el anterior dejará de funcionar"
                    onClick={() => openRegenerate(invitation)}
                  />
                </div>
              );
            }

            if (invitation.estado === "used") {
              return <span className="text-xs text-(--muted)">Ya usada</span>;
            }

            if (!isSuperAdmin) {
              return <span className="text-xs text-(--muted)">—</span>;
            }

            return (
              <ButtonsHub
                variant="secondary"
                icon="link"
                ariaLabel={`Reemitir invitación ${invitation.id}`}
                title="Generar un enlace nuevo"
                onClick={() => openReissue(invitation)}
              >
                Reemitir
              </ButtonsHub>
            );
          }}
        />
      </SurfaceCard>

      <ModalHub
        open={reissueTarget !== null}
        onClose={closeModal}
        title="Reemitir invitación"
        description="Se creará un enlace nuevo. Si el enlace actual sigue activo, dejará de funcionar."
        size="md"
      >
        {reissueTarget && (
          <div className="space-y-4">
            {modalError && <FeedbackBanner tone="error">{modalError}</FeedbackBanner>}
            {createdLink ? (
              renderCreatedLink(
                `Enlace nuevo para ${invitationTypeLabel(reissueTarget.tipo).toLowerCase()}. Cópialo ahora; no se podrá recuperar después.`,
              )
            ) : (
              <form onSubmit={reissueInvitation} className="space-y-4">
                <SelectsHub
                  id="admin-invitation-expiry"
                  label="Vigencia del nuevo enlace"
                  options={[
                    { value: "7", label: "7 días" },
                    { value: "14", label: "14 días" },
                    { value: "30", label: "30 días" },
                  ]}
                  value={expiresInDays}
                  onChange={(event) => setExpiresInDays(event.target.value)}
                />
                <div className="flex justify-end gap-2">
                  <ButtonsHub variant="ghost" onClick={closeModal}>
                    Cancelar
                  </ButtonsHub>
                  <ButtonsHub type="submit" variant="primary" disabled={reissuing}>
                    {reissuing ? "Generando…" : "Generar enlace"}
                  </ButtonsHub>
                </div>
              </form>
            )}
          </div>
        )}
      </ModalHub>

      <ModalHub
        open={activateTarget !== null}
        onClose={closeModal}
        title={
          activateTarget?.estado === "exhausted"
            ? "Ampliar límite de registros"
            : "Activar enlace abierto"
        }
        description="El enlace volverá a funcionar con la nueva configuración."
        size="md"
      >
        {activateTarget && (
          <form onSubmit={activateInvitation} className="space-y-4">
            {modalError && <FeedbackBanner tone="error">{modalError}</FeedbackBanner>}
            <p className="text-sm text-(--muted)">
              Enlace #{activateTarget.id} · Registros realizados:{" "}
              <strong className="text-(--foreground)">{activateTarget.usos}</strong>. El nuevo
              límite debe ser mayor que los registros ya realizados.
            </p>
            <InputsHub
              id="activate-open-max-usos"
              label="Límite total de registros"
              name="maxUsos"
              type="number"
              min={OPEN_INVITATION_MAX_USOS_MIN}
              max={OPEN_INVITATION_MAX_USOS_MAX}
              step={1}
              required
              value={activationMaxUsos}
              onChange={(event) => setActivationMaxUsos(event.target.value)}
            />
            <label className="block">
              <span className="ui-field-label">Vigencia</span>
              <select
                className="ui-field-control mt-1.5"
                value={activationExpires}
                onChange={(event) => setActivationExpires(event.target.value)}
              >
                <option value="never">Sin vencimiento</option>
                <option value="7">7 días</option>
                <option value="14">14 días</option>
                <option value="30">30 días</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <ButtonsHub variant="ghost" onClick={closeModal}>
                Cancelar
              </ButtonsHub>
              <ButtonsHub type="submit" variant="primary" disabled={activating}>
                {activating
                  ? "Activando…"
                  : activateTarget.estado === "exhausted"
                    ? "Ampliar límite"
                    : "Activar enlace"}
              </ButtonsHub>
            </div>
          </form>
        )}
      </ModalHub>

      <ModalHub
        open={regenerateTarget !== null}
        onClose={closeModal}
        title="Regenerar enlace abierto"
        description="Se generará un token nuevo. El enlace anterior dejará de funcionar; se conservan la vigencia, el límite y los registros."
        size="md"
      >
        {regenerateTarget && (
          <div className="space-y-4">
            {modalError && <FeedbackBanner tone="error">{modalError}</FeedbackBanner>}
            {createdLink ? (
              renderCreatedLink(
                "Enlace abierto regenerado. El enlace anterior dejó de funcionar; cópialo ahora porque no se podrá recuperar después.",
              )
            ) : (
              <>
                <p className="text-sm text-(--muted)">
                  Enlace #{regenerateTarget.id} · {regenerateTarget.usos} de{" "}
                  {regenerateTarget.max_usos ?? "—"} usos. El nuevo enlace solo se mostrará esta
                  vez.
                </p>
                <div className="flex justify-end gap-2">
                  <ButtonsHub variant="ghost" onClick={closeModal}>
                    Cancelar
                  </ButtonsHub>
                  <ButtonsHub
                    variant="primary"
                    icon="refresh-cw"
                    disabled={regenerating}
                    onClick={() => void regenerateInvitation()}
                  >
                    {regenerating ? "Generando…" : "Generar enlace nuevo"}
                  </ButtonsHub>
                </div>
              </>
            )}
          </div>
        )}
      </ModalHub>

      <ModalHub
        open={registrationsTarget !== null}
        onClose={closeModal}
        title="Aspirantes registrados"
        description={
          registrationsTarget
            ? `Enlace abierto #${registrationsTarget.id} · ${registrationsTarget.usos} de ${
                registrationsTarget.max_usos ?? "—"
              } usos`
            : undefined
        }
        size="md"
      >
        {registrationsTarget &&
          (registrationsTarget.registrados.length === 0 ? (
            <p className="text-sm text-(--muted)">
              Todavía no hay aspirantes registrados con este enlace.
            </p>
          ) : (
            <ul className="divide-y divide-(--border)">
              {registrationsTarget.registrados.map((registration) => (
                <li
                  key={registration.candidate_id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-(--foreground)">
                      {registration.nombre}
                    </p>
                    <p className="truncate text-xs text-(--muted)">
                      {registration.email ?? "Sin correo"} · {formatDate(registration.fecha)}
                    </p>
                  </div>
                  <ButtonsHub
                    variant="ghost"
                    href={`/candidatos/${registration.candidate_id}`}
                  >
                    Ver ficha
                  </ButtonsHub>
                </li>
              ))}
            </ul>
          ))}
      </ModalHub>
    </PageContainer>
  );
}
