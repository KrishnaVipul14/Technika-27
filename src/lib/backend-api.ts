import { getSupabase } from "@/lib/supabase/client";

/* ── Backend (Render) API. Registration and payment are handled server-side. ── */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

/** Signed-in call: sends the Supabase access token. */
export async function api<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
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

export const errorMessage = (data: unknown, fallback: string) => {
  const d = data as { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
  const field = Object.values(d?.details?.fieldErrors ?? {}).flat()[0];
  return field || d?.message || fallback;
};
