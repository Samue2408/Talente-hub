"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import ButtonsHub from "@/components/buttons-hub";
import DataTable, { type DataTableColumn } from "@/components/data-table";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import ModalHub from "@/components/modal-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TableRefreshButton from "@/components/table-refresh-button";
import type {
  CatalogData,
  CatalogItem,
  CatalogKey,
} from "@/lib/db/catalogs";

const CATALOG_TABS: { key: CatalogKey; label: string; singular: string }[] = [
  { key: "niveles", label: "Niveles académicos", singular: "nivel académico" },
  { key: "disponibilidades", label: "Disponibilidades", singular: "disponibilidad" },
  { key: "cargos", label: "Cargos", singular: "cargo" },
  { key: "tags", label: "Etiquetas", singular: "etiqueta" },
];

type ApiError = { error?: string };

type FormMode = { type: "create" } | { type: "edit"; item: CatalogItem };

export default function CatalogsAdmin() {
  const [catalogs, setCatalogs] = useState<CatalogData | null>(null);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeKey, setActiveKey] = useState<CatalogKey>("niveles");
  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [nameValue, setNameValue] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadCatalogs = useCallback(async () => {
    setListError("");
    try {
      const response = await fetch("/api/admin/catalogs", { cache: "no-store" });
      const data = (await response.json()) as { catalogs?: CatalogData } & ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudieron cargar los catálogos");
      setCatalogs(data.catalogs ?? null);
    } catch (loadError) {
      setListError(loadError instanceof Error ? loadError.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCatalogs();
  }, [loadCatalogs]);

  const activeTab = CATALOG_TABS.find((tab) => tab.key === activeKey) ?? CATALOG_TABS[0];
  const items = catalogs?.[activeKey] ?? [];

  function selectTab(key: CatalogKey) {
    setActiveKey(key);
    setActionError("");
    setNotice("");
  }

  function openCreate() {
    setNameValue("");
    setFormError("");
    setFormMode({ type: "create" });
  }

  function openEdit(item: CatalogItem) {
    setNameValue(item.nombre);
    setFormError("");
    setFormMode({ type: "edit", item });
  }

  function closeForm() {
    if (saving) return;
    setFormMode(null);
    setFormError("");
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!formMode) return;

    setSaving(true);
    setFormError("");
    try {
      const isEdit = formMode.type === "edit";
      const endpoint = isEdit
        ? `/api/admin/catalogs/${activeKey}/${formMode.item.id}`
        : `/api/admin/catalogs/${activeKey}`;
      const response = await fetch(endpoint, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre: nameValue }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el registro");

      setFormMode(null);
      setNotice(
        isEdit
          ? `${capitalize(activeTab.singular)} actualizado.`
          : `${capitalize(activeTab.singular)} creado.`,
      );
      await loadCatalogs();
    } catch (saveError) {
      setFormError(saveError instanceof Error ? saveError.message : "Error inesperado");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item: CatalogItem) {
    const confirmed = window.confirm(
      `¿Eliminar "${item.nombre}"? Esta acción no se puede deshacer.`,
    );
    if (!confirmed) return;

    setDeletingId(item.id);
    setActionError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/catalogs/${activeKey}/${item.id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar el registro");

      setNotice(`${capitalize(activeTab.singular)} eliminado.`);
      await loadCatalogs();
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : "Error inesperado");
    } finally {
      setDeletingId(null);
    }
  }

  const columns: DataTableColumn<CatalogItem>[] = [
    {
      id: "name",
      header: "Nombre",
      render: (item) => <span className="font-medium">{item.nombre}</span>,
    },
    {
      id: "usage",
      header: "Aspirantes",
      render: (item) =>
        item.usage === 0 ? (
          <span className="text-(--muted)">Sin uso</span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-(--brand-soft) px-2.5 py-1 text-xs font-semibold text-(--brand-deep) ring-1 ring-inset ring-(--border)">
            {item.usage} {item.usage === 1 ? "aspirante" : "aspirantes"}
          </span>
        ),
    },
  ];

  return (
    <PageContainer>
      <PageHeader
        title="Catálogos"
        description="Administra las opciones que se eligen al registrar o editar un aspirante."
      />

      <div
        role="tablist"
        aria-label="Catálogos"
        className="flex flex-wrap gap-1 rounded-[var(--radius-panel)] border border-(--border) bg-(--surface-muted) p-1"
      >
        {CATALOG_TABS.map((tab) => {
          const selected = tab.key === activeKey;
          const count = catalogs?.[tab.key].length;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`catalog-tab-${tab.key}`}
              aria-selected={selected}
              aria-controls={`catalog-panel-${tab.key}`}
              onClick={() => selectTab(tab.key)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-[var(--control-radius)] px-3.5 py-2 text-sm font-semibold transition-colors ${
                selected
                  ? "bg-(--surface) text-(--color-primary) shadow-sm ring-1 ring-inset ring-(--border)"
                  : "text-(--muted) hover:bg-(--surface) hover:text-(--color-primary)"
              }`}
            >
              <span>{tab.label}</span>
              {typeof count === "number" && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    selected
                      ? "bg-(--brand-soft) text-(--brand-deep)"
                      : "bg-(--surface) text-(--muted)"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {notice && <FeedbackBanner tone="success">{notice}</FeedbackBanner>}
      {actionError && <FeedbackBanner tone="error">{actionError}</FeedbackBanner>}

      <div
        role="tabpanel"
        id={`catalog-panel-${activeKey}`}
        aria-labelledby={`catalog-tab-${activeKey}`}
      >
        <SurfaceCard
          title={activeTab.label}
          description={
            loading
              ? "Cargando…"
              : `${items.length} ${items.length === 1 ? "registro" : "registros"}`
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              <TableRefreshButton onRefresh={loadCatalogs} disabled={loading} />
              <ButtonsHub variant="primary" icon="tag" onClick={openCreate}>
                Añadir {activeTab.singular}
              </ButtonsHub>
            </div>
          }
          padded={false}
        >
          <DataTable
            key={activeKey}
            rows={items}
            columns={columns}
            getRowId={(item) => item.id}
            getSearchText={(item) => item.nombre}
            searchId={`catalog-search-${activeKey}`}
            searchPlaceholder={`Buscar ${activeTab.singular}…`}
            pageSize={12}
            loading={loading}
            error={listError || undefined}
            emptyTitle={`No hay ${activeTab.label.toLowerCase()} registrados.`}
            emptyDescription={`Añade el primero para poder elegirlo al registrar un aspirante.`}
            renderActions={(item) => (
              <>
                <ButtonsHub
                  variant="secondary"
                  icon="pencil"
                  ariaLabel={`Editar ${item.nombre}`}
                  title="Editar"
                  onClick={() => openEdit(item)}
                />
                <ButtonsHub
                  variant="danger"
                  icon="trash"
                  ariaLabel={`Eliminar ${item.nombre}`}
                  title={
                    item.usage > 0
                      ? `En uso por ${item.usage} ${item.usage === 1 ? "aspirante" : "aspirantes"}`
                      : "Eliminar"
                  }
                  disabled={item.usage > 0 || deletingId === item.id}
                  onClick={() => void deleteItem(item)}
                />
              </>
            )}
          />
        </SurfaceCard>
      </div>

      <ModalHub
        open={formMode !== null}
        onClose={closeForm}
        title={
          formMode?.type === "edit"
            ? `Editar ${activeTab.singular}`
            : `Añadir ${activeTab.singular}`
        }
        description={
          formMode?.type === "edit"
            ? "El nuevo nombre se aplicará a todos los aspirantes que ya lo usan."
            : `Se agregará a la lista de ${activeTab.label.toLowerCase()}.`
        }
      >
        <form onSubmit={submitForm} className="space-y-4">
          {formError && <FeedbackBanner tone="error">{formError}</FeedbackBanner>}
          <InputsHub
            id="catalog-name"
            name="nombre"
            label="Nombre"
            icon="tag"
            value={nameValue}
            onChange={(event) => setNameValue(event.target.value)}
            required
            maxLength={80}
            autoFocus
          />
          <div className="flex justify-end gap-2 pt-2">
            <ButtonsHub variant="ghost" onClick={closeForm} disabled={saving}>
              Cancelar
            </ButtonsHub>
            <ButtonsHub type="submit" variant="primary" disabled={saving}>
              {saving ? "Guardando…" : formMode?.type === "edit" ? "Guardar cambios" : "Añadir"}
            </ButtonsHub>
          </div>
        </form>
      </ModalHub>
    </PageContainer>
  );
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
