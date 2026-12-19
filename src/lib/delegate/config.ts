/**
 * Delegate portal configuration.
 *
 * Going live needs no code change: once the backend is deployed, set
 *   NEXT_PUBLIC_DELEGATE_PORTAL=open
 * and redeploy. Requests go to NEXT_PUBLIC_API_URL (or
 * NEXT_PUBLIC_DELEGATE_API_URL when set). Until then every delegate page keeps showing "coming soon".
 *
 * For local testing without a backend, also set NEXT_PUBLIC_DELEGATE_API=mock
 * (ignored in production builds): requests are answered by an in-browser mock.
 */

const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export const delegateConfig = {
  /** Show the real portal instead of the "coming soon" pages. */
  portalOpen: process.env.NEXT_PUBLIC_DELEGATE_PORTAL === "open",

  /** Base URL of the backend (no trailing slash). */
  apiBaseUrl: trimTrailingSlash(
    process.env.NEXT_PUBLIC_DELEGATE_API_URL || process.env.NEXT_PUBLIC_API_URL || "",
  ),

  /** Development-only in-browser mock backend. */
  useMock:
    process.env.NEXT_PUBLIC_DELEGATE_API === "mock" &&
    process.env.NODE_ENV !== "production",

  /**
   * Display price in rupees per person (incl. convenience fee & GST). The
   * amount charged is the Eventrr ticket price of the delegate event on the
   * backend; keep this in sync with it. No discounts for Technika '27.
   */
  fees: {
    standard: 699,
  },

  /** A group room is one Eventrr booking, capped at 10 tickets. */
  maxGroupSize: 10,

  /** Group room codes: exactly 15 letters/digits. */
  roomIdLength: 15,

  /** How often room members re-check the room while it is open. */
  roomPollMs: 8_000,

  /** Abort any backend request that takes longer than this. */
  requestTimeoutMs: 15_000,

  /**
   * Right after creating/joining a room the backend can briefly report "no
   * room" (eventual consistency). Keep showing the room for this long.
   */
  pendingRoomGraceMs: 12_000,
} as const;

export const ROOM_ID_PATTERN = new RegExp(
  `^[A-Za-z0-9]{${delegateConfig.roomIdLength}}$`,
);

/** Keeps only letters/digits and caps the length of a typed/pasted room code. */
export function sanitizeRoomId(value: string): string {
  return value.replace(/[^A-Za-z0-9]/g, "").slice(0, delegateConfig.roomIdLength);
}

/** True when requests can be served (real backend configured, or mock). */
export function isDelegateBackendConfigured(): boolean {
  return delegateConfig.useMock || Boolean(delegateConfig.apiBaseUrl);
}
