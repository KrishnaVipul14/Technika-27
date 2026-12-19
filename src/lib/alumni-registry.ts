import { getSupabase } from "@/lib/supabase/client";

/** Form values sent to POST /alumni/register on the backend. */
export type AlumniDraft = {
  name: string;
  yearOfPassing: string;
  phone: string;
  email: string;
  size?: string;
};

/** Reusable type for event registration data (uses same structure as alumni) */
export type ParticipantRegistration = AlumniDraft;

export type AlumniProfileResult =
  | { status: "ready"; profile: { full_name: string | null; phone: string | null } }
  | { status: "missing" }
  | { status: "unavailable" };

export const alumniIntegrations = {
  merchandise: {
    sizes: ["XS", "S", "M", "L", "XL", "XXL"] as readonly string[],
  },
} as const;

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

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export type AlumniStatus =
  | { status: "unregistered" }
  | { status: "pending_payment" | "confirmed" | "failed"; details?: AlumniDraft; bookingId?: string; paymentUrl?: string };

export type AlumniRegisterResult =
  | { status: "pending_payment"; bookingId: string; paymentUrl: string }
  | { status: "confirmed"; message?: string };

async function api<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
  if (!API_URL) throw new Error("Registration is not available right now.");
  const client = getSupabase();
  const token = client ? (await client.auth.getSession()).data.session?.access_token : undefined;
  if (!token) throw new Error("Please sign in again.");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, ...(init?.body ? { "Content-Type": "application/json" } : {}) },
    });
  } catch {
    throw new Error("Could not reach the server. Please try again.");
  }
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data: data as T };
}

const errorMessage = (data: unknown, fallback: string) => {
  const d = data as { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
  const field = Object.values(d?.details?.fieldErrors ?? {}).flat()[0];
  return field || d?.message || fallback;
};

/** Current user's alumni registration; pending payments are re-checked server-side. */
export async function getAlumniStatus(): Promise<AlumniStatus> {
  const { ok, status, data } = await api<AlumniStatus>("/alumni/status");
  if (status === 404) return { status: "unregistered" };
  if (!ok) throw new Error(errorMessage(data, "Could not load your registration."));
  return data;
}

/** Registers (or resumes) and returns a payment link, or confirmed if already paid. */
export async function registerAlumni(draft: AlumniDraft): Promise<AlumniRegisterResult> {
  const { ok, data } = await api<AlumniRegisterResult>("/alumni/register", {
    method: "POST",
    body: JSON.stringify({ ...draft, size: draft.size || null }),
  });
  if (!ok) throw new Error(errorMessage(data, "Registration failed. Please try again."));
  return data;
}

/** Existing booking: syncs payment status; if unpaid, returns a fresh payment link. */
export type AlumniRefreshResult = {
  status: "pending_payment" | "confirmed" | "failed";
  bookingId?: string;
  paymentUrl?: string;
};

export async function refreshAlumniPayment(): Promise<AlumniRefreshResult> {
  const { ok, data } = await api<AlumniRefreshResult>("/alumni/refresh", { method: "POST" });
  if (!ok) throw new Error(errorMessage(data, "Could not refresh the payment status."));
  return data;
}

/** Ticket QR value of a confirmed registration. */
export async function getAlumniTicket(): Promise<{ ticketId: string; qrData: string } | null> {
  const { ok, data } = await api<{ ticketId: string; qrData: string }>("/alumni/qr");
  return ok ? data : null;
}
