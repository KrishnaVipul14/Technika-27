"use client";

import { useEffect, useState } from "react";
import { delegateApi } from "@/lib/delegate/api";
import { TicketQr } from "@/components/ticket-qr";

/** The signed-in delegate's own entry QR (each group member has their own). */
export function DelegateTicket() {
  const [ticket, setTicket] = useState<{ qrData: string; ticketId: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    delegateApi
      .getTicket(controller.signal)
      .then((t) => !controller.signal.aborted && setTicket(t))
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  if (!ticket) return null;
  return <TicketQr value={ticket.qrData} ticketId={ticket.ticketId} className="mx-auto mt-4 flex" />;
}
