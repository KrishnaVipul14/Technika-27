import { getSupabase } from "@/lib/supabase/client";
import { api, errorMessage } from "@/lib/backend-api";

/** Form values sent to POST /alumni/register on the backend. */
export type AlumniDraft = {
  name: string;
  yearOfPassing: string;
  phone: string;
  email: string;
};

/** Reusable type for event registration data (uses same structure as alumni) */
export type ParticipantRegistration = AlumniDraft;

export type AlumniProfileResult =
  | { status: "ready"; profile: { full_name: string | null; phone: string | null } }
  | { status: "missing" }
  | { status: "unavailable" };

/** Read only existing columns, filtered to the AuthProvider user's own profile. */
export async function readAlumniProfile(userId: string, signal: AbortSignal): Promise<AlumniProfileResult> {
  try {
    const client = getSupabase();
    if (!client) return { status: "unavailable" };
    const { data, error } = await client.from("profiles")
      .select("full_name,phone")
      .eq("id", userId)
      .abortSignal(signal)
      .maybeSingle();
    if (error) return { status: "unavailable" };
    if (!data) return { status: "missing" };
    return {
      status: "ready",
      profile: {
        full_name: typeof data.full_name === "string" ? data.full_name.trim() || null : null,
        phone: typeof data.phone === "string" ? data.phone.trim() || null : null,
      },
    };
  } catch {
    return { status: "unavailable" };
  }
}

/* ── Backend (Render) API. Registration and payment are handled server-side. ── */

export type AlumniStatus =
  /** `blocked`: why this user can't register (e.g. holds a delegate pass). */
  | { status: "unregistered"; blocked?: string }
  | { status: "pending_payment" | "confirmed" | "failed"; details?: AlumniDraft; bookingId?: string; paymentUrl?: string };

export type AlumniRegisterResult =
  | { status: "pending_payment"; bookingId: string; paymentUrl: string }
  | { status: "confirmed"; message?: string };

/** Current user's saved alumni registration. `blocked` says why they can't register. */
export async function getAlumniStatus(signal?: AbortSignal): Promise<AlumniStatus> {
  const { ok, status, data } = await api<AlumniStatus>("/alumni/status", { signal });
  if (status === 404) {
    const blocked = (data as { blocked?: unknown })?.blocked;
    return { status: "unregistered", ...(typeof blocked === "string" && blocked && { blocked }) };
  }
  if (!ok) throw new Error(errorMessage(data, "Could not load your registration."));
  return data;
}

/** Registers (or resumes) and returns a payment link, or confirmed if already paid. */
export async function registerAlumni(draft: AlumniDraft): Promise<AlumniRegisterResult> {
  const { ok, data } = await api<AlumniRegisterResult>("/alumni/register", {
    method: "POST",
    body: JSON.stringify(draft),
  });
  if (!ok) throw new Error(errorMessage(data, "Registration failed. Please try again."));
  return data;
}

/** Result of checking an existing booking, with a checkout link when requested. */
export type AlumniRefreshResult = {
  status: "pending_payment" | "confirmed" | "failed";
  bookingId?: string;
  paymentUrl?: string;
  ticketId?: string;
};

export async function refreshAlumniPayment(action: "status" | "resume"): Promise<AlumniRefreshResult> {
  const { ok, data } = await api<AlumniRefreshResult>("/alumni/refresh", {
    method: "POST",
    body: JSON.stringify({ action }),
  });
  if (!ok) throw new Error(errorMessage(data, "Could not refresh the payment status."));
  return data;
}

/** Ticket QR value of a confirmed registration. */
export async function getAlumniTicket(): Promise<{ ticketId: string; qrData: string } | null> {
  const { ok, data } = await api<{ ticketId: string; qrData: string }>("/alumni/qr");
  return ok ? data : null;
}
