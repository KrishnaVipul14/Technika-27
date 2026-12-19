"use client";

import { getSupabase } from "@/lib/supabase/client";
import { delegateConfig } from "./config";
import {
  EMPTY_USER_STATUS,
  extractRoomId,
  messageFrom,
  normalizePaymentStatus,
  parseRoom,
  parseUserStatus,
  safePaymentUrl,
  type DelegateDetails,
  type DelegatePaymentStatus,
  type DelegateRoom,
  type DelegateUserStatus,
} from "./status";

export type DelegateApiErrorCode =
  | "unavailable" // backend not configured yet
  | "unauthenticated" // no signed-in Supabase session
  | "timeout"
  | "network"
  | "conflict" // already in a group / already registered (HTTP 400/409)
  | "not_found"
  | "http";

export class DelegateApiError extends Error {
  constructor(
    message: string,
    readonly code: DelegateApiErrorCode,
    readonly status = 0,
  ) {
    super(message);
    this.name = "DelegateApiError";
  }
}

export const isAbortError = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

type Method = "GET" | "POST" | "DELETE";

interface RequestOptions {
  method?: Method;
  body?: Record<string, unknown>;
  signal?: AbortSignal;
}

interface ApiResponse {
  status: number;
  ok: boolean;
  data: unknown;
}

export interface SessionIdentity {
  token: string;
  userId: string;
  email: string;
}

/** The signed-in user's Supabase access token, sent as a Bearer token. */
async function getIdentity(): Promise<SessionIdentity> {
  const client = getSupabase();
  if (!client) {
    throw new DelegateApiError(
      "The account service is unavailable. Please try again later.",
      "unavailable",
    );
  }
  const { data } = await client.auth.getSession();
  const session = data.session;
  if (!session?.access_token || !session.user) {
    throw new DelegateApiError("Please sign in to continue.", "unauthenticated", 401);
  }
  return {
    token: session.access_token,
    userId: session.user.id,
    email: session.user.email || "",
  };
}

/** Abort on the caller's signal OR after the configured timeout. */
function withTimeout(signal?: AbortSignal) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, delegateConfig.requestTimeoutMs);
  const forward = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener("abort", forward, { once: true });
  return {
    signal: controller.signal,
    timedOut: () => timedOut,
    dispose: () => {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", forward);
    },
  };
}

async function request(path: string, options: RequestOptions = {}): Promise<ApiResponse> {
  const { method = "GET", body, signal } = options;
  const identity = await getIdentity();

  if (delegateConfig.useMock) {
    // Loaded on demand so the mock never ships in production bundles.
    const { mockDelegateRequest } = await import("./mock");
    return mockDelegateRequest(method, path, body, identity);
  }
  if (!delegateConfig.apiBaseUrl) {
    throw new DelegateApiError(
      "Delegate registrations are not open yet. Please check back soon.",
      "unavailable",
    );
  }

  const timeout = withTimeout(signal);
  try {
    const resp = await fetch(`${delegateConfig.apiBaseUrl}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${identity.token}`,
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: timeout.signal,
      cache: "no-store",
    });
    const text = await resp.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text.slice(0, 300) };
    }
    return { status: resp.status, ok: resp.ok, data };
  } catch (error) {
    if (isAbortError(error)) {
      if (timeout.timedOut()) {
        throw new DelegateApiError(
          "The owl is taking too long. Please check your connection and try again.",
          "timeout",
        );
      }
      throw error; // caller cancelled: propagate the AbortError untouched
    }
    throw new DelegateApiError(
      "Could not reach the delegate office. Please check your connection.",
      "network",
    );
  } finally {
    timeout.dispose();
  }
}

function fail(resp: ApiResponse, fallback: string): never {
  const message = messageFrom(resp.data, fallback);
  const lower = message.toLowerCase();
  const conflict =
    resp.status === 409 ||
    (resp.status === 400 && (lower.includes("already") || lower.includes("exists")));
  throw new DelegateApiError(
    message,
    conflict ? "conflict" : resp.status === 404 ? "not_found" : "http",
    resp.status,
  );
}

const roomPath = (roomId: string) =>
  `/delegate/status/room/${encodeURIComponent(roomId)}`;

/** Page URL the payment gateway returns to (without query/hash). */
const callbackUrl = () => `${window.location.origin}${window.location.pathname}`;

export interface PaymentStart {
  /** Already confirmed (e.g. zero-amount or instant confirmation). */
  confirmed: boolean;
  paymentUrl: string;
}

function parsePaymentStart(resp: ApiResponse): PaymentStart {
  const confirmed =
    normalizePaymentStatus((resp.data as { status?: unknown } | null)?.status) ===
    "confirmed";
  return { confirmed, paymentUrl: safePaymentUrl(resp.data) };
}

export const delegateApi = {
  getIdentity,

  /** 404 means the user has no delegate record and is in no room. */
  async getUserStatus(signal?: AbortSignal): Promise<DelegateUserStatus> {
    const resp = await request("/delegate/status/user", { signal });
    // 404 = no pass yet; it may say why the user can't register (`blocked`).
    if (resp.status === 404) return { ...EMPTY_USER_STATUS, blocked: parseUserStatus(resp.data).blocked };
    if (!resp.ok) fail(resp, "Could not read your delegate status.");
    return parseUserStatus(resp.data);
  },

  /** The signed-in delegate's own entry ticket; null until the pass is paid. */
  async getTicket(signal?: AbortSignal): Promise<{ qrData: string; ticketId: string } | null> {
    const resp = await request("/delegate/qr", { signal });
    const data = resp.data as { qrData?: unknown; ticketId?: unknown } | null;
    if (!resp.ok || typeof data?.qrData !== "string") return null;
    return { qrData: data.qrData, ticketId: typeof data.ticketId === "string" ? data.ticketId : "" };
  },

  /** Returns `null` when the room no longer exists (deleted by its owner). */
  async getRoom(roomId: string, signal?: AbortSignal): Promise<DelegateRoom | null> {
    const resp = await request(roomPath(roomId), { signal });
    if (resp.status === 404) return null;
    if (!resp.ok) fail(resp, "Could not read the room details.");
    return parseRoom(resp.data, roomId);
  },

  async startSoloPayment(details: DelegateDetails): Promise<PaymentStart> {
    const resp = await request("/delegate/register/self", {
      method: "POST",
      body: { ...details, callbackUrl: callbackUrl() },
    });
    if (!resp.ok) fail(resp, "Registration failed. Please try again.");
    return parsePaymentStart(resp);
  },

  async createRoom(details: Omit<DelegateDetails, "email">): Promise<string> {
    const resp = await request("/delegate/create", { method: "POST", body: { ...details } });
    if (!resp.ok) fail(resp, "Could not create the room.");
    const roomId = extractRoomId(resp.data);
    if (!roomId) {
      throw new DelegateApiError(
        "The room was created but no room code was returned. Please refresh.",
        "http",
        resp.status,
      );
    }
    return roomId;
  },

  async joinRoom(details: Omit<DelegateDetails, "email"> & { roomId: string }): Promise<string> {
    const resp = await request("/delegate/join", { method: "POST", body: { ...details } });
    if (!resp.ok) fail(resp, "Could not join the room.");
    return extractRoomId(resp.data) || details.roomId;
  },

  async leaveRoom(roomId: string): Promise<void> {
    const resp = await request("/delegate/leave", { method: "DELETE", body: { roomId } });
    if (!resp.ok) fail(resp, "Could not leave the room.");
  },

  async deleteRoom(roomId: string): Promise<void> {
    const resp = await request("/delegate/delete", { method: "DELETE", body: { roomId } });
    if (!resp.ok) fail(resp, "Could not delete the room.");
  },

  async startGroupPayment(roomId: string): Promise<PaymentStart> {
    const resp = await request("/delegate/register/group", {
      method: "POST",
      body: { roomId, callbackUrl: callbackUrl() },
    });
    if (!resp.ok) fail(resp, "Could not start the payment. Please try again.");
    return parsePaymentStart(resp);
  },
};

export type { DelegatePaymentStatus };
