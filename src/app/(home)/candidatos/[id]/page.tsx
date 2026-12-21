import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import AvailabilityPill, { Pill } from "@/components/availability-pill";
import ButtonsHub from "@/components/buttons-hub";
import IconsByName from "@/components/iconsByName";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import { assertCandidateAccess, requirePageAuth } from "@/lib/auth/auth";
import { getAge } from "@/lib/date";
import {
  getCityName,
  getDepartmentName,
  getDocumentTypeLabel,
} from "@/lib/candidate-catalogs";
import { getCandidateDetail, listActivePsychologists } from "@/lib/db/candidates";
import { listCandidateInvitations } from "@/lib/db/invitations";
import CandidateCvManager from "./candidate-cv-manager";
import CandidateInvitations from "./candidate-invitations";
import CandidateOwnerForm from "./candidate-owner-form";

function formatDateOnly(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;

  const [, year, month, day] = match;
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))));
}

function formatTimestamp(value: string): string {
  const iso = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function Field({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-xs font-semibold text-(--muted)">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm text-(--foreground)">{children}</dd>
    </div>
  );
}

function ChipList({
  items,
  empty,
}: {
  items: { id: number; nombre: string }[];
  empty: string;
}) {
  if (items.length === 0) {
    return <span className="text-(--muted)">{empty}</span>;
  }

  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item.id}>
          <span className="inline-flex items-center rounded-full bg-(--surface-muted) px-2.5 py-1 text-xs font-medium text-(--foreground) ring-1 ring-inset ring-(--border)">
            {item.nombre}
          </span>
        </li>
      ))}
    </ul>
  );
}

type CandidateDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CandidateDetailPage({
  params,
}: CandidateDetailPageProps) {
  const auth = await requirePageAuth();
  const { id: rawId } = await params;
  const candidateId = Number(rawId);

  if (!Number.isSafeInteger(candidateId) || candidateId <= 0) {
    notFound();
  }

  const candidate = await getCandidateDetail(auth, candidateId);
  if (!candidate) {
    notFound();
  }

  // The SQL scope already filters access; this keeps the guard explicit.
  assertCandidateAccess(auth, candidate);

  const invitations = (await listCandidateInvitations(auth, candidate.id)) ?? [];

  const fullName = `${candidate.nombres} ${candidate.apellidos}`;
  const age = getAge(candidate.fecha_nacimiento);
  const isSuperAdmin = auth.user.role === "SUPERADMIN";
  const psychologistOptions = isSuperAdmin
    ? (await listActivePsychologists()).map((psychologist) => ({
        value: String(psychologist.id),
        label: `${psychologist.nombres} ${psychologist.apellidos}`,
      }))
    : [];

  // Si la propietaria actual fue desactivada, mantenla visible para no
  // mostrar el aspirante como "sin asignar" por error.
  if (
    candidate.propietario_psicologa_fk !== null &&
    !psychologistOptions.some(
      (option) => option.value === String(candidate.propietario_psicologa_fk),
    )
  ) {
    psychologistOptions.unshift({
      value: String(candidate.propietario_psicologa_fk),
      label: `${candidate.propietario_nombre ?? "Psicóloga"} (inactiva)`,
    });
  }

  return (
    <PageContainer>
      <PageHeader
        title={fullName}
        description="Ficha del aspirante y datos de seguimiento."
        actions={
          <>
            <ButtonsHub href="/candidatos" variant="ghost" icon="arrow-left">
              Volver
            </ButtonsHub>
            <ButtonsHub
              href="#invitaciones"
              variant="secondary"
              icon="mail"
            >
              Invitar
            </ButtonsHub>
            <ButtonsHub
              href={`/candidatos/${candidate.id}/editar`}
              variant="primary"
              icon="pencil"
            >
              Editar
            </ButtonsHub>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <AvailabilityPill value={candidate.disponibilidad} />
        <Pill tone={candidate.cv_object_key ? "success" : "muted"}>
          {candidate.cv_object_key ? "Hoja de vida adjunta" : "Sin hoja de vida"}
        </Pill>
        {candidate.propietario_nombre ? (
          <Pill tone="muted">Propietaria: {candidate.propietario_nombre}</Pill>
        ) : (
          <Pill tone="warning">Sin asignar</Pill>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(20rem,1fr)] xl:items-start">
        <div className="space-y-5">
          <SurfaceCard title="Datos personales">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Tipo de documento">
                {getDocumentTypeLabel(candidate.tipo_documento) ||
                  candidate.tipo_documento || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Número de documento">
                {candidate.numero_documento || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Fecha de nacimiento">
                {formatDateOnly(candidate.fecha_nacimiento)}
              </Field>
              <Field label="Edad">
                {age === null
                  ? <span className="text-(--muted)">—</span>
                  : `${age} ${age === 1 ? "año" : "años"}`}
              </Field>
              <Field label="Género">
                {candidate.genero || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Departamento de residencia">
                {getDepartmentName(candidate.departamento_codigo) ||
                  candidate.departamento_codigo || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Ciudad de residencia">
                {getCityName(candidate.departamento_codigo, candidate.ciudad_codigo) ||
                  candidate.ciudad_codigo || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Teléfono">
                <a
                  href={`tel:${candidate.telefono}`}
                  className="inline-flex items-center gap-2 text-(--color-tertiary) hover:underline"
                >
                  <IconsByName name="phone" size={16} aria-hidden="true" />
                  {candidate.telefono}
                </a>
              </Field>
              <Field label="Correo electrónico" wide>
                <a
                  href={`mailto:${candidate.email}`}
                  className="inline-flex items-center gap-2 text-(--color-tertiary) hover:underline"
                >
                  <IconsByName name="mail" size={16} aria-hidden="true" />
                  <span className="break-all">{candidate.email}</span>
                </a>
              </Field>
            </dl>
          </SurfaceCard>

          <SurfaceCard title="Perfil profesional">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Field label="Nivel académico">
                {candidate.nivel_academico || <span className="text-(--muted)">—</span>}
              </Field>
              <Field label="Disponibilidad">
                <AvailabilityPill value={candidate.disponibilidad} />
              </Field>
              <Field label="Profesiones" wide>
                {(candidate.profesiones_cuoc ?? []).length === 0 && !candidate.profesion_manual ? (
                  <span className="text-(--muted)">Sin profesiones registradas.</span>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {(candidate.profesiones_cuoc ?? []).map((item) => (
                      <li key={item.codigo}>
                        <span className="inline-flex items-center rounded-full bg-(--brand-soft) px-2.5 py-1 text-xs font-medium text-(--color-primary) ring-1 ring-inset ring-(--border)">
                          {item.denominacion ? `${item.nombre} (${item.denominacion})` : item.nombre}
                        </span>
                      </li>
                    ))}
                    {candidate.profesion_manual && (
                      <li key="manual">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-(--surface-muted) px-2.5 py-1 text-xs font-medium text-(--foreground) ring-1 ring-inset ring-(--border)">
                          {candidate.profesion_manual}
                          <span className="text-(--muted)">Declarada</span>
                        </span>
                      </li>
                    )}
                  </ul>
                )}
              </Field>
              <Field label="Cargos" wide>
                <ChipList items={candidate.cargos} empty="Sin cargos asignados." />
              </Field>
              <Field label="Etiquetas" wide>
                <ChipList items={candidate.tags} empty="Sin etiquetas asignadas." />
              </Field>
            </dl>
          </SurfaceCard>

          <SurfaceCard title="Seguimiento">
            <dl className="grid gap-4">
              <Field label="Referido por">
                {candidate.referido_por || (
                  <span className="text-(--muted)">—</span>
                )}
              </Field>
              <Field label="Observaciones">
                <p className="whitespace-pre-line">
                  {candidate.observacion_cand || (
                    <span className="text-(--muted)">Sin observaciones.</span>
                  )}
                </p>
              </Field>
              <Field label="Notas">
                <p className="whitespace-pre-line">
                  {candidate.notas || (
                    <span className="text-(--muted)">Sin notas.</span>
                  )}
                </p>
              </Field>
            </dl>
          </SurfaceCard>
        </div>

        <div className="space-y-5">
          {isSuperAdmin && (
            <SurfaceCard title="Asignación">
              <CandidateOwnerForm
                candidateId={candidate.id}
                currentOwnerId={candidate.propietario_psicologa_fk}
                psychologists={psychologistOptions}
              />
            </SurfaceCard>
          )}

          <SurfaceCard title="Registro">
            <dl className="grid gap-4">
              <Field label="Registrado por">
                {candidate.creado_por_nombre ?? (
                  <span className="text-(--muted)">—</span>
                )}
              </Field>
              <Field label="Psicóloga propietaria">
                {candidate.propietario_nombre ?? (
                  <span className="text-(--muted)">Sin asignar</span>
                )}
              </Field>
              <Field label="Creado">{formatTimestamp(candidate.created_at)}</Field>
              <Field label="Última actualización">
                {formatTimestamp(candidate.updated_at)}
              </Field>
            </dl>
            <p className="mt-4 border-t border-(--border) pt-3 text-xs text-(--muted)">
              Ficha #{candidate.id}
            </p>
          </SurfaceCard>

          <SurfaceCard title="Hoja de vida">
            {candidate.cv_object_key ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 text-sm text-(--foreground)">
                  Hoja de vida adjunta y protegida.
                </p>
                <ButtonsHub
                  href={`/api/candidates/${candidate.id}/cv`}
                  download
                  variant="secondary"
                  icon="file-text"
                >
                  Descargar
                </ButtonsHub>
              </div>
            ) : (
              <p className="text-sm text-(--muted)">
                Este aspirante todavía no tiene una hoja de vida adjunta.
              </p>
            )}

            <div className="mt-4 border-t border-(--border) pt-4">
              <CandidateCvManager
                candidateId={candidate.id}
                hasCv={Boolean(candidate.cv_object_key)}
              />
            </div>

            <p className="mt-3 text-xs text-(--muted)">
              Las hojas de vida se almacenan de forma privada en Cloudflare R2.
            </p>
          </SurfaceCard>

          <div id="invitaciones" className="scroll-mt-24">
            <SurfaceCard title="Invitaciones">
              <p className="mb-4 text-sm text-(--muted)">
                Comparte un enlace para que el aspirante actualice sus datos de
                contacto y perfil. Cada enlace es de un solo uso.
              </p>
              <CandidateInvitations
                candidateId={candidate.id}
                invitations={invitations}
              />
            </SurfaceCard>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
