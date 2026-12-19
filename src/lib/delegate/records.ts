"use client";

import { getSupabase } from "@/lib/supabase/client";
import type { DelegateDetails } from "./status";

/**
 * Supabase reads used by the delegate portal. Writes to delegate tables are
 * made only by the backend (see supabase/migrations/*_delegate_portal.sql):
 * RLS gives the browser read access to the user's own rows and nothing else.
 */

/** Prefill values from the user's `profiles` row. Empty fields when unknown. */
export async function readDelegateProfile(
  userId: string,
  email: string,
): Promise<DelegateDetails> {
  const empty = { name: "", email, phone: "", college: "" };
  const client = getSupabase();
  if (!client) return empty;
  try {
    const { data } = await client
      .from("profiles")
      .select("full_name, phone, college")
      .eq("id", userId)
      .maybeSingle();
    return {
      name: (data?.full_name || "").trim(),
      email,
      phone: (data?.phone || "").trim(),
      college: (data?.college || "").trim(),
    };
  } catch {
    return empty;
  }
}

/**
 * Room the backend recorded for this user in `delegate_registrations`.
 * Used to recover the room when the status endpoint briefly reports none.
 * Returns "" when there is no row, the table does not exist yet, or on error.
 */
export async function readRecordedRoomId(userId: string): Promise<string> {
  const client = getSupabase();
  if (!client) return "";
  try {
    const { data, error } = await client
      .from("delegate_registrations")
      .select("room_id")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) return "";
    return typeof data?.room_id === "string" ? data.room_id : "";
  } catch {
    return "";
  }
}

const ROOM_CACHE_KEY = "technika27_delegate_room";

export interface CachedRoom {
  uid: string;
  roomId: string;
  role: "owner" | "member";
}

/** Last known room for this browser, scoped to the signed-in user. */
export const roomCache = {
  read(uid: string): CachedRoom | null {
    try {
      const parsed = JSON.parse(localStorage.getItem(ROOM_CACHE_KEY) || "null");
      if (
        parsed?.uid === uid &&
        typeof parsed.roomId === "string" &&
        parsed.roomId &&
        (parsed.role === "owner" || parsed.role === "member")
      ) {
        return parsed as CachedRoom;
      }
    } catch {
      /* corrupted or unavailable storage */
    }
    return null;
  },
  write(entry: CachedRoom) {
    try {
      localStorage.setItem(ROOM_CACHE_KEY, JSON.stringify({ ...entry, ts: Date.now() }));
    } catch {
      /* storage unavailable (private mode / quota) */
    }
  },
  clear() {
    try {
      localStorage.removeItem(ROOM_CACHE_KEY);
    } catch {
      /* ignore */
    }
  },
};
