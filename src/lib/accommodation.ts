import { api, errorMessage } from "@/lib/backend-api";

/** Same offer as Technika 2K25. The backend charges the Eventrr ticket price; keep in sync. */
export const ACCOMMODATION_FEE = 1499;

export type AccommodationDraft = {
  name: string;
  phone: string;
  college: string;
  preferences: string;
};

export type AccommodationStatus =
  /** `blocked`: why this user can't book (BIT Patna student, paid alumni). */
  | { status: "unregistered"; blocked?: string }
  | {
      status: "pending_payment" | "confirmed" | "failed";
      details?: Partial<AccommodationDraft> & { email?: string };
      bookingId?: string;
      paymentUrl?: string;
    };

export type AccommodationResult = {
  status: "pending_payment" | "confirmed" | "failed";
  bookingId?: string;
  paymentUrl?: string;
};

export async function getAccommodationStatus(): Promise<AccommodationStatus> {
  const { ok, status, data } = await api<AccommodationStatus>("/accommodation/status");
  if (status === 404) {
    const blocked = (data as { blocked?: unknown })?.blocked;
    return { status: "unregistered", ...(typeof blocked === "string" && blocked && { blocked }) };
  }
  if (!ok) throw new Error(errorMessage(data, "Could not load your booking."));
  return data;
}

/** Books (or resumes) and returns a payment link, or confirmed if already paid. */
export async function registerAccommodation(draft: AccommodationDraft): Promise<AccommodationResult> {
  const { ok, data } = await api<AccommodationResult>("/accommodation/register", {
    method: "POST",
    body: JSON.stringify({ ...draft, preferences: draft.preferences || null }),
  });
  if (!ok) throw new Error(errorMessage(data, "Booking failed. Please try again."));
  return data;
}

/** Existing booking: syncs the payment; if unpaid, returns a fresh payment link. */
export async function refreshAccommodationPayment(): Promise<AccommodationResult> {
  const { ok, data } = await api<AccommodationResult>("/accommodation/refresh", { method: "POST" });
  if (!ok) throw new Error(errorMessage(data, "Could not refresh the payment status."));
  return data;
}

export async function getAccommodationTicket(): Promise<{ ticketId: string; qrData: string } | null> {
  const { ok, data } = await api<{ ticketId: string; qrData: string }>("/accommodation/qr");
  return ok ? data : null;
}
