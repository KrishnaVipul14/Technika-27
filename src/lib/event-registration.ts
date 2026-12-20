import { getSupabase } from "@/lib/supabase/client";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export type RegisteredEvents = Record<string, string>;

/** Backend rules: BIT Patna = all events free; paid alumni/delegate pass = solo events free. */
export type FreeAccess = "all" | "solo" | null;

export type RegistrationStatus = {
  access?: FreeAccess;
  /** Fee in rupees for this user per open event slug: 0 = free; missing = closed. */
  fees?: Record<string, number>;
  /** Older backends: free registration allowed. */
  eligible?: boolean;
  events: RegisteredEvents;
};

export type RegisterResult =
  | { status: "confirmed" }
  | { status: "pending_payment"; paymentUrl: string };

async function eventApi<T>(path: string, userId: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  if (!API_URL) throw new Error("Event registration is temporarily unavailable.");

  const session = (await getSupabase()?.auth.getSession())?.data.session;
  if (!session || session.user.id !== userId) throw new Error("Please sign in again.");

  const { json, ...rest } = init ?? {};
  const response = await fetch(`${API_URL}/event${path}`, {
    ...rest,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(json !== undefined && { "Content-Type": "application/json" }),
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "The event request failed. Please try again.");
  }
  return response.json() as Promise<T>;
}

export const getRegistrationStatus = (userId: string, signal: AbortSignal) =>
  eventApi<RegistrationStatus>("/registration-status", userId, { signal });

export const getRegisteredEvents = (userId: string, signal: AbortSignal) =>
  eventApi<{ events: RegisteredEvents }>("/registered", userId, { signal });

/** `details` is needed for paid events; omit it to resume a pending payment. */
export const registerForEvent = (userId: string, slug: string, details?: { name: string; phone: string }) =>
  eventApi<RegisterResult>(`/${encodeURIComponent(slug)}/register`, userId, { method: "POST", json: details ?? {} });
