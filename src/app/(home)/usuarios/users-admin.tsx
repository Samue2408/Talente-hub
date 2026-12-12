"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import DataTable, { type DataTableColumn } from "@/components/data-table";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import ModalHub from "@/components/modal-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TableRefreshButton from "@/components/table-refresh-button";
import TableFilterSelect from "@/components/table-filter-select";

type ManagedUser = {
  id: number;
  nombres: string;
  apellidos: string;
  email: string;
  activo: number;
  created_at: string;
  rol_nombre: "SUPERADMIN" | "PSICOLOGA";
};

type ApiError = { error?: string };

export default function UsersAdmin({ currentUserId }: { currentUserId: number }) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<number | null>(null);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const data = (await response.json()) as { users?: ManagedUser[] } & ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo cargar usuarios");
      setUsers(data.users ?? []);
    } catch (loadError) {
      setListError(loadError instanceof Error ? loadError.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function createPsychologist(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setActionError("");
    setNotice("");
    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombres: formData.get("nombres"),
          apellidos: formData.get("apellidos"),
          email: formData.get("email"),
          password: formData.get("password"),
        }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo crear el usuario");
      form.reset();
      setCreateOpen(false);
      setNotice("Cuenta de psicóloga creada.");
      await loadUsers();
    } catch (createError) {
      setActionError(createError instanceof Error ? createError.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  async function changeStatus(user: ManagedUser) {
    setPendingUserId(user.id);
    setActionError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activo: user.activo !== 1 }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar el usuario");
      setNotice(user.activo === 1 ? "Cuenta desactivada y sesiones revocadas." : "Cuenta activada.");
      await loadUsers();
    } catch (updateError) {
      setActionError(updateError instanceof Error ? updateError.message : "Error inesperado");
    } finally {
      setPendingUserId(null);
    }
  }

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        if (roleFilter && user.rol_nombre !== roleFilter) return false;
        if (statusFilter === "active" && user.activo !== 1) return false;
        if (statusFilter === "inactive" && user.activo === 1) return false;
        return true;
      }),
    [roleFilter, statusFilter, users],
  );

  const activeFilterCount = [roleFilter, statusFilter].filter(Boolean).length;
  const clearFilters = () => {
    setRoleFilter("");
    setStatusFilter("");
  };

  const columns: DataTableColumn<ManagedUser>[] = [
    {
      id: "name",
      header: "Nombre",
      render: (user) => (
        <span className="font-medium">
          {user.nombres} {user.apellidos}{user.id === currentUserId ? " (tú)" : ""}
        </span>
      ),
    },
    { id: "email", header: "Correo", render: (user) => user.email },
    {
      id: "role",
      header: "Rol",
      render: (user) => user.rol_nombre === "SUPERADMIN" ? "Superadmin" : "Psicóloga",
    },
    {
      id: "status",
      header: "Estado",
      render: (user) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${user.activo === 1
          ? "bg-(--color-success-soft) text-(--color-success) ring-(--color-success-border)"
          : "bg-(--surface-muted) text-(--muted) ring-(--border)"}`}>
          {user.activo === 1 ? "Activa" : "Inactiva"}
        </span>
      ),
    },
  ];

  const filters = (
    <div
      id="users-table-search-filters"
      hidden={!filtersOpen}
      className={`min-w-0 rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-3 sm:p-4 ${
        filtersOpen
          ? "grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          : "hidden"
      }`}
    >
      <TableFilterSelect
        id="users-filter-role"
        label="Filtrar por rol"
        allLabel="Rol: todos"
        value={roleFilter}
        options={[
          { value: "SUPERADMIN", label: "Superadmin" },
          { value: "PSICOLOGA", label: "Psicóloga" },
        ]}
        onChange={setRoleFilter}
        fullWidth
      />
      <TableFilterSelect
        id="users-filter-status"
        label="Filtrar por estado"
        allLabel="Estado: todos"
        value={statusFilter}
        options={[
          { value: "active", label: "Activas" },
          { value: "inactive", label: "Inactivas" },
        ]}
        onChange={setStatusFilter}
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
      ariaControls="users-table-search-filters"
    >
      Filtros
      {activeFilterCount > 0 && (
        <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-(--brand-soft) px-1.5 text-xs text-(--brand-ink)">
          {activeFilterCount}
        </span>
      )}
    </ButtonsHub>
  );

  return (
    <PageContainer>
      <PageHeader
        title="Usuarios"
        description="Administra las cuentas y el acceso del equipo."
        actions={
          <ButtonsHub variant="primary" icon="user" onClick={() => { setActionError(""); setCreateOpen(true); }}>
            Crear psicóloga
          </ButtonsHub>
        }
      />

      {notice && <FeedbackBanner tone="success">{notice}</FeedbackBanner>}
      {actionError && !createOpen && <FeedbackBanner tone="error">{actionError}</FeedbackBanner>}

      <SurfaceCard
        title="Cuentas del equipo"
        description={loading ? "Cargando cuentas…" : `${users.length} ${users.length === 1 ? "cuenta" : "cuentas"}`}
        action={<TableRefreshButton onRefresh={loadUsers} disabled={loading} />}
        padded={false}
      >
        <DataTable
          rows={filteredUsers}
          columns={columns}
          getRowId={(user) => user.id}
          getSearchText={(user) => `${user.nombres} ${user.apellidos} ${user.email} ${user.rol_nombre}`}
          searchId="users-table-search"
          searchPlaceholder="Buscar cuenta…"
          filters={filters}
          toolbarActions={filterToggle}
          resetPageKey={`${roleFilter}|${statusFilter}`}
          pageSize={10}
          loading={loading}
          error={listError || undefined}
          emptyTitle="No hay usuarios para mostrar."
          emptyDescription="Las cuentas creadas aparecerán aquí."
          renderActions={(user) => {
            const isCurrentUser = user.id === currentUserId;
            return isCurrentUser && user.activo === 1 ? (
              <span className="text-xs text-(--muted)">Tu cuenta</span>
            ) : (
              <ButtonsHub
                variant={user.activo === 1 ? "danger" : "success"}
                disabled={pendingUserId === user.id}
                onClick={() => void changeStatus(user)}
              >
                {pendingUserId === user.id ? "Guardando…" : user.activo === 1 ? "Desactivar" : "Activar"}
              </ButtonsHub>
            );
          }}
        />
      </SurfaceCard>

      <ModalHub
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Crear cuenta de psicóloga"
        description="La cuenta nueva tendrá el rol Psicóloga."
      >
        <form onSubmit={createPsychologist} className="space-y-4">
          {actionError && <FeedbackBanner tone="error">{actionError}</FeedbackBanner>}
          <InputsHub id="nombres" name="nombres" label="Nombres" required maxLength={100} autoComplete="given-name" />
          <InputsHub id="apellidos" name="apellidos" label="Apellidos" required maxLength={100} autoComplete="family-name" />
          <InputsHub id="email" name="email" label="Correo electrónico" icon="user" type="email" required maxLength={254} autoComplete="email" />
          <InputsHub id="password" name="password" label="Contraseña inicial" icon="lock" type="password" showPasswordToggle required minLength={8} maxLength={128} autoComplete="new-password" />
          <div className="flex justify-end gap-2 pt-2">
            <ButtonsHub variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancelar
            </ButtonsHub>
            <ButtonsHub type="submit" variant="primary" disabled={submitting}>
              {submitting ? "Creando…" : "Crear cuenta"}
            </ButtonsHub>
          </div>
        </form>
      </ModalHub>
    </PageContainer>
  );
}
