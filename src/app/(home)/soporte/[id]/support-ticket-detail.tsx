"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import ButtonsHub from "@/components/buttons-hub";
import FeedbackBanner from "@/components/feedback-banner";
import PageContainer from "@/components/page-container";
import PageHeader from "@/components/page-header";
import SurfaceCard from "@/components/surface-card";
import TextareasHub from "@/components/textareas-hub";
import type {
  SupportHistoryEntry,
  SupportTicketRecord,
  SupportTicketStatus,
} from "@/lib/db/support";
import type { UserRole } from "@/lib/users/users.service";

type ApiError = { error?: string };
type DetailResponse = {
  ticket?: SupportTicketRecord;
  history?: SupportHistoryEntry[];
  canReply?: boolean;
} & ApiError;

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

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

export default function SupportTicketDetail({
  ticketId,
  role,
}: {
  ticketId: number;
  role: UserRole;
}) {
  const isSuperAdmin = role === "SUPERADMIN";
  const [ticket, setTicket] = useState<SupportTicketRecord | null>(null);
  const [history, setHistory] = useState<SupportHistoryEntry[]>([]);
  const [canReply, setCanReply] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}`, { cache: "no-store" });
      const data = (await response.json()) as DetailResponse;
      if (!response.ok || !data.ticket) {
        throw new Error(data.error ?? "No se pudo cargar el ticket");
      }
      setTicket(data.ticket);
      setHistory(data.history ?? []);
      setCanReply(Boolean(data.canReply));
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo enviar el mensaje");
      setMessage("");
      await loadTicket();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  async function updateStatus(status: "en_proceso" | "resuelto") {
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(`/api/support/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = (await response.json()) as ApiError;
      if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar el estado");
      await loadTicket();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : "Error inesperado");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title={ticket ? ticket.asunto : "Ticket de soporte"}
        description={
          ticket
            ? `Ticket #${ticket.id}${isSuperAdmin ? ` · ${ticket.creador_nombre}` : ""}`
            : "Consulta la solicitud y su historial."
        }
        actions={
          <ButtonsHub variant="secondary" href="/soporte" icon="arrow-left">
            Volver a soporte
          </ButtonsHub>
        }
      />

      {error && <FeedbackBanner tone="error">{error}</FeedbackBanner>}
      {loading && !ticket ? (
        <SurfaceCard><p className="text-sm text-(--muted)">Cargando ticket…</p></SurfaceCard>
      ) : ticket ? (
        <>
          <SurfaceCard
            title="Seguimiento"
            description={`Estado: ${statusLabel(ticket.estado, !isSuperAdmin)} · Creado ${formatDate(ticket.created_at)}`}
            action={
              isSuperAdmin ? (
                <div className="flex flex-wrap gap-2">
                  {ticket.estado !== "en_proceso" && (
                    <ButtonsHub
                      variant="secondary"
                      disabled={submitting}
                      onClick={() => void updateStatus("en_proceso")}
                    >
                      {ticket.estado === "resuelto" ? "Reabrir" : "Tomar caso"}
                    </ButtonsHub>
                  )}
                  {ticket.estado !== "resuelto" && (
                    <ButtonsHub
                      variant="success"
                      disabled={submitting}
                      onClick={() => void updateStatus("resuelto")}
                    >
                      Resolver
                    </ButtonsHub>
                  )}
                </div>
              ) : undefined
            }
          >
            <ol className="space-y-4">
              {history.map((event) => (
                <li key={event.id} className="rounded-[var(--control-radius)] border border-(--border) bg-(--surface-muted) p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-(--color-primary)">
                      {event.actor_nombre}
                      <span className="ml-2 text-xs font-normal text-(--muted)">
                        {event.actor_rol === "SUPERADMIN" ? "Superadmin" : "Psicóloga"}
                      </span>
                    </p>
                    <time className="text-xs text-(--muted)" dateTime={event.created_at}>
                      {formatDate(event.created_at)}
                    </time>
                  </div>
                  {event.tipo === "estado" ? (
                    <p className="mt-2 text-sm text-(--muted)">
                      Cambió el estado de {event.estado_anterior ? statusLabel(event.estado_anterior, !isSuperAdmin) : "—"} a{" "}
                      <strong>{statusLabel(event.estado_nuevo, !isSuperAdmin)}</strong>.
                    </p>
                  ) : (
                    <>
                      {event.tipo === "creacion" && (
                        <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-(--muted)">
                          Ticket creado
                        </p>
                      )}
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm text-(--foreground)">
                        {event.mensaje}
                      </p>
                      {event.estado_anterior !== event.estado_nuevo && (
                        <p className="mt-2 text-xs text-(--muted)">
                          Estado: {statusLabel(event.estado_anterior ?? "nuevo", !isSuperAdmin)} → {statusLabel(event.estado_nuevo, !isSuperAdmin)}
                        </p>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ol>
          </SurfaceCard>

          {canReply ? (
            <SurfaceCard title="Responder">
              <form onSubmit={sendMessage} className="space-y-4">
                <TextareasHub
                  id="reply"
                  label="Mensaje"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  maxLength={5000}
                  required
                />
                <div className="flex justify-end">
                  <ButtonsHub type="submit" variant="primary" disabled={submitting}>
                    {submitting ? "Enviando…" : "Enviar respuesta"}
                  </ButtonsHub>
                </div>
              </form>
            </SurfaceCard>
          ) : (
            <FeedbackBanner tone="info">
              {ticket.estado === "resuelto"
                ? "Este ticket está resuelto. El superadministrador puede reabrirlo si hace falta."
                : isSuperAdmin
                  ? "Envía una respuesta para habilitar el siguiente mensaje de la psicóloga."
                  : "Podrás añadir otro mensaje cuando el superadministrador responda."}
            </FeedbackBanner>
          )}
        </>
      ) : (
        <SurfaceCard>
          <p className="text-sm text-(--muted)">No se pudo encontrar este ticket.</p>
        </SurfaceCard>
      )}
    </PageContainer>
  );
}
