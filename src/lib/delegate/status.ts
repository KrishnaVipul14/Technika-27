/**
 * Shapes and normalisers for delegate backend responses. The backend has used
 * several response shapes over time, so everything is parsed defensively here
 * and the UI only ever sees these typed values.
 */

export type DelegatePaymentStatus = "none" | "pending" | "confirmed" | "failed";

export interface DelegateDetails {
  name: string;
  email: string;
  phone: string;
  college: string;
}

export interface DelegateUserStatus {
  /** Payment state of the user's own delegate pass (solo or via a group). */
  payment: DelegatePaymentStatus;
  isOwner: boolean;
  isMember: boolean;
  /** Group room the user belongs to, if any. */
  roomId: string;
  /** Details the backend already holds for the user, if any. */
  details: Partial<DelegateDetails>;
  /** Why this user can't buy a delegate pass (e.g. paid alumni); "" if allowed. */
  blocked: string;
}

export interface DelegateMember {
  uid?: string;
  name: string;
  email: string;
  phone?: string;
  college?: string;
}

export interface DelegateRoom {
  roomId: string;
  owner: DelegateMember | null;
  users: DelegateMember[];
  payment: DelegatePaymentStatus;
}

export const EMPTY_USER_STATUS: DelegateUserStatus = Object.freeze({
  payment: "none",
  isOwner: false,
  isMember: false,
  roomId: "",
  details: Object.freeze({}),
  blocked: "",
}) as DelegateUserStatus;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const str = (value: unknown): string =>
  typeof value === "string" ? value.trim() : typeof value === "number" ? String(value) : "";

export function normalizePaymentStatus(value: unknown): DelegatePaymentStatus {
  const status = str(value).toLowerCase().replace(/[\s-]+/g, "_");
  if (["success", "paid", "confirmed"].includes(status)) return "confirmed";
  if (["pending", "pending_payment", "created", "initiated"].includes(status)) {
    return "pending";
  }
  if (["failed", "payment_failed", "cancelled", "canceled"].includes(status)) {
    return "failed";
  }
  return "none";
}

export function parseUserStatus(data: unknown): DelegateUserStatus {
  if (!isObject(data)) return EMPTY_USER_STATUS;
  const room = isObject(data.room) ? data.room : {};
  return {
    payment: normalizePaymentStatus(data.status ?? data.paymentStatus),
    isOwner: data.isOwner === true,
    isMember: data.isMember === true,
    roomId: str(data.roomId) || str(room.roomId),
    details: {
      ...(str(data.name) && { name: str(data.name) }),
      ...(str(data.email) && { email: str(data.email) }),
      ...(str(data.phone) && { phone: str(data.phone) }),
      ...(str(data.college) && { college: str(data.college) }),
    },
    blocked: str(data.blocked),
  };
}

function parseMember(value: unknown): DelegateMember | null {
  if (!isObject(value)) return null;
  const member: DelegateMember = {
    name: str(value.name),
    email: str(value.email),
  };
  if (str(value.uid)) member.uid = str(value.uid);
  if (str(value.phone)) member.phone = str(value.phone);
  if (str(value.college)) member.college = str(value.college);
  return member.name || member.email ? member : null;
}

/** Accepts `{ owner, users, roomId }` or `{ room: { ... } }`. */
export function parseRoom(data: unknown, fallbackRoomId = ""): DelegateRoom {
  const room = isObject(data) && isObject(data.room) ? data.room : data;
  if (!isObject(room)) {
    return { roomId: fallbackRoomId, owner: null, users: [], payment: "none" };
  }
  const users = Array.isArray(room.users)
    ? room.users.map(parseMember).filter((m): m is DelegateMember => m !== null)
    : [];
  return {
    roomId: str(room.roomId) || fallbackRoomId,
    owner: parseMember(room.owner),
    users,
    payment: normalizePaymentStatus(room.status ?? room.paymentStatus),
  };
}

/** Room id returned by create/join, across the response shapes seen so far. */
export function extractRoomId(data: unknown): string {
  if (!isObject(data)) return "";
  const room = isObject(data.room) ? data.room : {};
  const nested = isObject(data.data) ? data.data : {};
  return str(data.roomId) || str(room.roomId) || str(nested.roomId);
}

/** Does this room list the given user as owner or member? */
export function roomRoleFor(
  room: DelegateRoom,
  user: { id: string; email?: string | null },
): "owner" | "member" | null {
  const email = (user.email || "").toLowerCase();
  const matches = (m: DelegateMember | null) =>
    Boolean(m && ((m.uid && m.uid === user.id) || (email && m.email.toLowerCase() === email)));
  if (matches(room.owner)) return "owner";
  if (room.users.some(matches)) return "member";
  return null;
}

/** Payment links must be absolute http(s) URLs — never `javascript:` etc. */
export function safePaymentUrl(data: unknown): string {
  if (!isObject(data)) return "";
  const raw = str(data.paymentUrl) || str(data.url);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

export function messageFrom(data: unknown, fallback: string): string {
  return (isObject(data) && str(data.message)) || fallback;
}
