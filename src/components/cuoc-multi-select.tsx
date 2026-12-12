"use client";

import { useEffect, useRef, useState } from "react";
import IconsByName from "@/components/iconsByName";

export type CuocValue = {
  codigo: string;
  nombre: string;
  denominacion?: string | null;
};

type Result = {
  codigo: string;
  nombre: string;
  denominacion: string | null;
};

type Props = {
  id: string;
  label: string;
  name: string;
  manualName?: string;
  defaultValues?: CuocValue[];
  defaultManualValue?: string | null;
  helpText?: string;
};

function keyOf(item: CuocValue) {
  return item.codigo;
}

function labelOf(item: CuocValue | Result) {
  return item.denominacion ? `${item.nombre} (${item.denominacion})` : item.nombre;
}

export default function CuocMultiSelect({
  id,
  label,
  name,
  manualName,
  defaultValues = [],
  defaultManualValue = "",
  helpText,
}: Props) {
  const [selected, setSelected] = useState<CuocValue[]>(defaultValues);
  const [manualProfession, setManualProfession] = useState(defaultManualValue ?? "");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/profesiones-cuoc?q=${encodeURIComponent(q)}`);
        const data = (await res.json()) as { results?: Result[] };
        setResults(Array.isArray(data.results) ? data.results : []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [query]);

  function add(item: Result) {
    setSelected((prev) => (prev.some((p) => p.codigo === item.codigo) ? prev : [...prev, { codigo: item.codigo, nombre: item.nombre, denominacion: item.denominacion }]));
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  function remove(code: string) {
    setSelected((prev) => prev.filter((p) => p.codigo !== code));
  }

  function addManualProfession() {
    const value = query.trim();
    if (!manualName || !value || value.length > 160 || manualProfession) return;
    setManualProfession(value);
    setQuery("");
    setResults([]);
    setOpen(false);
  }

  return (
    <div ref={rootRef} className="min-w-0">
      <label htmlFor={id} className="ui-field-label">{label}</label>
      <input type="hidden" name={name} value={JSON.stringify(selected.map(({ codigo, denominacion }) => ({ codigo, denominacion: denominacion ?? null })))} />
      {manualName && (
        <input type="hidden" name={manualName} value={manualProfession} />
      )}
      <div className="ui-field-control mt-1.5 flex-wrap gap-2 py-2">
        {selected.map((item) => (
          <span key={keyOf(item)} className="inline-flex max-w-full items-center gap-1 rounded-full bg-(--brand-soft) px-2.5 py-1 text-xs font-medium text-(--color-primary) ring-1 ring-inset ring-(--border)">
            <span className="truncate">{labelOf(item)}</span>
            <button type="button" onClick={() => remove(item.codigo)} className="shrink-0 rounded-full p-0.5 text-(--muted) hover:bg-white/70 hover:text-(--foreground)" aria-label={`Quitar ${item.nombre}`}>
              <IconsByName name="x" size={12} aria-hidden="true" />
            </button>
          </span>
        ))}
        {manualProfession && (
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-(--surface-muted) px-2.5 py-1 text-xs font-medium text-(--foreground) ring-1 ring-inset ring-(--border)">
            <span className="truncate">{manualProfession} (declarada)</span>
            <button
              type="button"
              onClick={() => setManualProfession("")}
              className="shrink-0 rounded-full p-0.5 text-(--muted) hover:bg-white/70 hover:text-(--foreground)"
              aria-label={`Quitar profesión declarada ${manualProfession}`}
            >
              <IconsByName name="x" size={12} aria-hidden="true" />
            </button>
          </span>
        )}
        <div className="relative min-w-[12rem] flex-1">
          <input
            id={id}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            placeholder={selected.length === 0 ? "Buscar por nombre o denominación..." : "Agregar otra profesión..."}
            className="w-full min-w-0 bg-transparent text-sm text-(--foreground) outline-none placeholder:text-(--muted)"
            autoComplete="off"
          />
          {open && (
            query.trim().length >= 2 ||
            (manualName && query.trim().length > 0)
          ) && (
            <div className="absolute left-0 top-full z-30 mt-2 max-h-64 w-full min-w-[18rem] overflow-auto rounded-(--control-radius) border border-(--border) bg-(--surface) py-1 shadow-lg">
              {query.trim().length < 2 ? (
                <p className="px-3 py-2 text-sm text-(--muted)">
                  Escribe al menos dos caracteres para buscar en CUOC.
                </p>
              ) : loading ? (
                <p className="px-3 py-2 text-sm text-(--muted)">Buscando...</p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-(--muted)">No se encontraron profesiones oficiales.</p>
              ) : (
                results.map((r, idx) => {
                  const already = selected.some((p) => p.codigo === r.codigo);
                  return (
                    <button
                      key={`${r.codigo}-${r.denominacion ?? "occ"}-${idx}`}
                      type="button"
                      disabled={already}
                      onClick={() => add(r)}
                      className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-(--surface-muted) disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-(--foreground)">{r.nombre}</span>
                        <span className="block text-xs text-(--muted)">
                          {r.denominacion ? `Denominación: ${r.denominacion} ` : ""}Código CUOC {r.codigo}
                        </span>
                      </span>
                      {already && <span className="shrink-0 text-xs text-(--muted)">Agregada</span>}
                    </button>
                  );
                })
              )}
              {manualName &&
                !manualProfession &&
                !loading &&
                query.trim().length > 0 && (
                <button
                  type="button"
                  disabled={!query.trim() || query.trim().length > 160}
                  onClick={addManualProfession}
                  className="flex w-full items-start border-t border-(--border) px-3 py-2 text-left text-sm font-medium text-(--color-tertiary) hover:bg-(--surface-muted) disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Usar “{query.trim()}” como profesión manual
                </button>
              )}
              {manualName && query.trim().length > 160 && (
                <p className="px-3 py-2 text-xs text-(--color-danger)">
                  La profesión manual no puede superar 160 caracteres.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      {helpText && <p className="mt-1.5 text-xs text-(--muted)">{helpText}</p>}
    </div>
  );
}
