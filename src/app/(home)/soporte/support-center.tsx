"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import InputsHub from "@/components/inputs-hub";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TextareasHub from "@/components/textareas-hub";
import type { UserRole } from "@/lib/users/users.service";
import type { SupportTicketListItem, SupportTicketStatus } from "@/lib/db/support";

type ApiError = { error?: string };

const statusStyles: Record<SupportTicketStatus, string> = {
  nuevo: "bg-(--color-warning-soft) text-(--color-warning)",
  en_proceso: "bg-(--brand-soft) text-(--color-primary)",
  esperando_psicologa: "bg-(--color-success-soft) text-(--color-success)",
  resuelto: "bg-(--surface-muted) text-(--muted)",
};

function statusLabel(status: SupportTicketStatus, isPsychologist: boolean): string {
  switch (status) {
    case "nuevo":
      return "Nuevo";
    case "en_proceso":
      return "En proceso";
    case "esperando_psicologa":
      return isPsychologist ? "Esperando tu respuesta" : "Esperando a la psicóloga";
    case "resuelto":
      return "Resuelto";
  }
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export default function SupportCenter({ role }: { role: UserRole }) {
  const isPsychologist = role === "PSICOLOGA";
  const [tickets, setTickets] = useState<SupportTicketListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [formError, setFormError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setListError("");
    try {
      const response = await fetch("/api/support/tickets", { cache: "no-store" });
      const data = (await response.json()) as { tickets?: SupportTicketListItem[] } & ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudieron cargar los tickets");
      setTickets(data.tickets ?? []);
    } catch (error) {
      setListError(error instanceof Error ? error.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  async function createTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setFormError("");
    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = (await response.json()) as { ticketId?: number } & ApiError;
      if (!response.ok || !data.ticketId) {
        throw new Error(data.error ?? "No se pudo crear el ticket");
      }
      setSubject("");
      setMessage("");
      setFormOpen(false);
      await loadTickets();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Soporte"
        description={
          isPsychologist
            ? "Crea solicitudes y consulta las respuestas y el historial de cada caso."
            : "Revisa las solicitudes del equipo y gestiona su seguimiento."
        }
        actions={
          isPsychologist ? (
            <ButtonsHub
              variant="primary"
              icon={formOpen ? "close" : "life-buoy"}
              onClick={() => {
                setFormOpen((open) => !open);
                setFormError("");
              }}
            >
              {formOpen ? "Cancelar" : "Crear ticket"}
            </ButtonsHub>
          ) : undefined
        }
      />

      {formOpen && isPsychologist && (
        <SurfaceCard title="Nueva solicitud" description="Describe el problema con el detalle necesario.">
          <form onSubmit={createTicket} className="space-y-4">
            <InputsHub
              id="ticket-subject"
              label="Asunto"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              maxLength={150}
              required
            />
            <TextareasHub
              id="ticket-message"
              label="Descripción"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              maxLength={5000}
              required
            />
            {formError && <FeedbackBanner tone="error">{formError}</FeedbackBanner>}
            <div className="flex justify-end">
              <ButtonsHub type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Enviando…" : "Enviar solicitud"}
              </ButtonsHub>
            </div>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard
        title={isPsychologist ? "Mis tickets" : "Tickets del equipo"}
        description={
          loading
            ? "Cargando…"
            : `${tickets.length} ${tickets.length === 1 ? "ticket" : "tickets"}`
        }
        action={
          <ButtonsHub
            variant="secondary"
            icon="refresh-cw"
            onClick={() => void loadTickets()}
            disabled={loading}
            ariaLabel="Actualizar tickets"
          />
        }
      >
        {listError ? (
          <FeedbackBanner tone="error">{listError}</FeedbackBanner>
        ) : loading ? (
          <p className="text-sm text-(--muted)">Cargando tickets…</p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-(--muted)">
            {isPsychologist ? "Aún no has creado tickets." : "No hay tickets registrados."}
          </p>
        ) : (
          <ul className="space-y-3">
            {tickets.map((ticket) => (
              <li key={ticket.id}>
                <Link
                  href={`/soporte/${ticket.id}`}
                  className="block rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-4 transition-colors hover:border-(--border-strong) hover:bg-(--surface)"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-(--color-primary)">
                        {ticket.asunto}
                        <span className="ml-2 text-xs font-normal text-(--muted)">#{ticket.id}</span>
                      </h3>
                      {!isPsychologist && (
                        <p className="mt-1 text-xs text-(--muted)">{ticket.creador_nombre}</p>
                      )}
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[ticket.estado]}`}>
                      {statusLabel(ticket.estado, isPsychologist)}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-2 whitespace-pre-wrap text-sm text-(--foreground)">
                    {ticket.ultimo_mensaje}
                  </p>
                  <p className="mt-3 text-xs text-(--muted)">
                    Actualizado {formatDate(ticket.updated_at)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SurfaceCard>
    </PageContainer>
  );
}
