import { getSupabase } from "@/lib/supabase/client";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

export type RegisteredEvents = Record<string, string>;

async function eventApi<T>(path: string, userId: string, init?: RequestInit): Promise<T> {
  if (!API_URL) throw new Error("Event registration is temporarily unavailable.");

  const session = (await getSupabase()?.auth.getSession())?.data.session;
  if (!session || session.user.id !== userId) throw new Error("Please sign in again.");

  const response = await fetch(`${API_URL}/event${path}`, {
    ...init,
    cache: "no-store",
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || "The event request failed. Please try again.");
  }
  return response.json() as Promise<T>;
}

export const getRegistrationStatus = (userId: string, signal: AbortSignal) =>
  eventApi<{ eligible: boolean; events: RegisteredEvents }>("/registration-status", userId, { signal });

export const getRegisteredEvents = (userId: string, signal: AbortSignal) =>
  eventApi<{ events: RegisteredEvents }>("/registered", userId, { signal });

export const registerForEvent = (userId: string, slug: string) =>
  eventApi<{ status: "confirmed" }>(`/${encodeURIComponent(slug)}/register`, userId, { method: "POST" });
