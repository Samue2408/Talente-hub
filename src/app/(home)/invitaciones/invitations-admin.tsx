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
import ModalHub from "@/components/modal-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SelectsHub from "@/components/selects-hub";
import SurfaceCard from "@/components/surface-card";
import TableFilterSelect from "@/components/table-filter-select";
import type {
  AdminInvitationListItem,
  InvitationState,
} from "@/lib/db/invitations";

type ApiError = { error?: string };

const stateLabels: Record<InvitationState, string> = {
  active: "Activa",
  used: "Usada",
  revoked: "Revocada",
  expired: "Vencida",
};

const stateTones: Record<InvitationState, PillTone> = {
  active: "success",
  used: "muted",
  revoked: "muted",
  expired: "warning",
};

function invitationTypeLabel(type: string): string {
  return type === "Invitacion" ? "Registro" : "Actualización";
}

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium" }).format(date);
}

export default function InvitationsAdmin() {
  const [invitations, setInvitations] = useState<AdminInvitationListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [stateFilter, setStateFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");
  const [selectedInvitation, setSelectedInvitation] =
    useState<AdminInvitationListItem | null>(null);
  const [expiresInDays, setExpiresInDays] = useState("7");
  const [reissuing, setReissuing] = useState(false);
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
      if (
        invitation.propietario_psicologa_fk !== null
      ) {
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
          { value: "used", label: "Usadas" },
          { value: "revoked", label: "Revocadas" },
          { value: "expired", label: "Vencidas" },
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
          { value: "Invitacion", label: "Registro" },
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
        invitation.candidato_nombre ? (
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
      id: "expiry",
      header: "Vigencia",
      render: (invitation) => (
        <span className="flex flex-col text-sm">
          <span>Vence {formatDate(invitation.expires_at)}</span>
          {invitation.used_at && (
            <span className="text-xs text-(--muted)">
              Usada {formatDate(invitation.used_at)}
            </span>
          )}
        </span>
      ),
      sortLabel: "Vigencia",
      sortValue: (invitation) => invitation.expires_at,
    },
  ];

  async function reissueInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedInvitation) return;

    setReissuing(true);
    setModalError("");
    setCreatedLink("");
    setCopied(false);
    try {
      const response = await fetch(
        `/api/admin/invitations/${selectedInvitation.id}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expiresInDays: Number(expiresInDays) }),
        },
      );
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

  function closeReissue() {
    if (reissuing) return;
    setSelectedInvitation(null);
    setExpiresInDays("7");
    setModalError("");
    setCreatedLink("");
    setCopied(false);
  }

  return (
    <PageContainer>
      <PageHeader
        title="Invitaciones"
        description="Consulta el estado de los enlaces y emite uno nuevo cuando haga falta."
      />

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
          renderActions={(invitation) =>
            invitation.estado === "used" ? (
              <span className="text-xs text-(--muted)">Ya usada</span>
            ) : (
              <ButtonsHub
                variant="secondary"
                icon="link"
                ariaLabel={`Reemitir invitación ${invitation.id}`}
                title="Generar un enlace nuevo"
                onClick={() => {
                  setSelectedInvitation(invitation);
                  setExpiresInDays("7");
                  setModalError("");
                  setCreatedLink("");
                }}
              >
                Reemitir
              </ButtonsHub>
            )
          }
        />
      </SurfaceCard>

      <ModalHub
        open={selectedInvitation !== null}
        onClose={closeReissue}
        title="Reemitir invitación"
        description="Se creará un enlace nuevo. Si el enlace actual sigue activo, dejará de funcionar."
        size="md"
      >
        {selectedInvitation && (
          <div className="space-y-4">
            {modalError && <FeedbackBanner tone="error">{modalError}</FeedbackBanner>}
            {createdLink ? (
              <div className="space-y-3">
                <FeedbackBanner tone="success">
                  {`Enlace nuevo para ${invitationTypeLabel(selectedInvitation.tipo).toLowerCase()}. Cópialo ahora; no se podrá recuperar después.`}
                </FeedbackBanner>
                <input
                  ref={linkInputRef}
                  readOnly
                  value={createdLink}
                  aria-label="Enlace nuevo de invitación"
                  className="ui-field-control mt-0 w-full text-xs"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <div className="flex justify-end gap-2">
                  <ButtonsHub variant="ghost" onClick={closeReissue}>
                    Cerrar
                  </ButtonsHub>
                  <ButtonsHub variant="secondary" onClick={copyLink}>
                    {copied ? "Copiado" : "Copiar enlace"}
                  </ButtonsHub>
                </div>
              </div>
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
                  <ButtonsHub variant="ghost" onClick={closeReissue}>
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
    </PageContainer>
  );
}
