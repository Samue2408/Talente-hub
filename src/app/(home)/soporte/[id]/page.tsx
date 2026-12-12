import { notFound } from "next/navigation";
import { requirePageAuth } from "@/lib/auth/auth";
import SupportTicketDetail from "./support-ticket-detail";

export default async function SupportTicketPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const auth = await requirePageAuth();
  const { id } = await params;
  const ticketId = Number(id);
  if (!Number.isSafeInteger(ticketId) || ticketId <= 0) notFound();

  return (
    <SupportTicketDetail
      ticketId={ticketId}
      role={auth.user.role}
    />
  );
}
