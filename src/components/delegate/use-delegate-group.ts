"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { delegateApi, DelegateApiError, isAbortError } from "@/lib/delegate/api";
import { delegateConfig, ROOM_ID_PATTERN, sanitizeRoomId } from "@/lib/delegate/config";
import { runPayment } from "@/lib/delegate/payment";
import { readDelegateProfile, readRecordedRoomId, roomCache } from "@/lib/delegate/records";
import { roomRoleFor, type DelegateRoom } from "@/lib/delegate/status";
import { validateDetails, type DetailErrors } from "./validation";

export type GroupMode = "create" | "join";

interface Membership {
  isOwner: boolean;
  isMember: boolean;
  roomId: string;
}

const NO_MEMBERSHIP: Membership = { isOwner: false, isMember: false, roomId: "" };

interface FormState {
  name: string;
  phone: string;
  college: string;
  roomId: string;
}

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

/**
 * Group delegate pass: create or join a room, see its members, leave/delete
 * it, and (owner only) pay for the whole room. Ported from Technika 2K25 with:
 *  - Supabase auth tokens and a Supabase `delegate_registrations` read in
 *    place of the Firestore room-recovery fallback;
 *  - a single status request per refresh (2K25 made two identical calls);
 *  - polling that pauses in background tabs, never overlaps itself and stops
 *    on unmount / sign-out;
 *  - stale responses ignored after the user or room changes;
 *  - one payment at a time and safe, https-only gateway URLs.
 */
export function useDelegateGroup() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id || "";
  const userEmail = user?.email || "";

  const [ready, setReady] = useState(false);
  const [membership, setMembership] = useState<Membership>(NO_MEMBERSHIP);
  const [room, setRoom] = useState<DelegateRoom | null>(null);
  const [blocked, setBlocked] = useState("");
  const [soloConfirmed, setSoloConfirmed] = useState(false);
  const [groupConfirmed, setGroupConfirmed] = useState(false);
  const [mode, setMode] = useState<GroupMode>("create");
  const [form, setForm] = useState<FormState>({ name: "", phone: "", college: "", roomId: "" });
  const [fieldErrors, setFieldErrors] = useState<DetailErrors & { roomId?: string }>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState(false);

  const busyRef = useRef(false);
  const refreshingRef = useRef(false);
  const pendingRoomRef = useRef({ roomId: "", ts: 0 });
  const userRef = useRef({ id: userId, email: userEmail });
  const awaitingGatewayRef = useRef(false);

  useEffect(() => {
    userRef.current = { id: userId, email: userEmail };
  }, [userId, userEmail]);

  const markPendingRoom = (roomId: string) => {
    pendingRoomRef.current = { roomId, ts: Date.now() };
  };
  const freshPendingRoomId = () => {
    const pending = pendingRoomRef.current;
    return pending.roomId && Date.now() - pending.ts <= delegateConfig.pendingRoomGraceMs
      ? pending.roomId
      : "";
  };

  const enterRoom = useCallback((next: DelegateRoom, role: "owner" | "member") => {
    setMembership({ isOwner: role === "owner", isMember: role === "member", roomId: next.roomId });
    setRoom(next);
    roomCache.write({ uid: userRef.current.id, roomId: next.roomId, role });
  }, []);

  const clearRoom = useCallback((message = "") => {
    roomCache.clear();
    pendingRoomRef.current = { roomId: "", ts: 0 };
    setMembership(NO_MEMBERSHIP);
    setRoom(null);
    setGroupConfirmed(false);
    if (message) setNotice(message);
  }, []);

  /** Opens `roomId` if the backend lists the current user in it. */
  const verifyAndOpenRoom = useCallback(
    async (roomId: string, signal?: AbortSignal) => {
      if (!roomId) return false;
      try {
        const candidate = await delegateApi.getRoom(roomId, signal);
        if (!candidate || signal?.aborted) return false;
        const role = roomRoleFor(candidate, userRef.current);
        if (!role) return false;
        enterRoom(candidate, role);
        return true;
      } catch (err) {
        if (isAbortError(err)) throw err;
        return false;
      }
    },
    [enterRoom],
  );

  /** Reconciles membership + room with the backend. */
  const refreshStatus = useCallback(
    async (signal?: AbortSignal) => {
      const forUser = userRef.current.id;
      const stale = () => signal?.aborted || userRef.current.id !== forUser;

      const status = await delegateApi.getUserStatus(signal);
      if (stale()) return;
      setBlocked(status.blocked);
      setSoloConfirmed(status.payment === "confirmed" && !status.roomId);
      setGroupConfirmed(status.payment === "confirmed" && Boolean(status.roomId));

      if (status.roomId) {
        if (status.roomId === pendingRoomRef.current.roomId) {
          pendingRoomRef.current = { roomId: "", ts: 0 };
        }
        const next = await delegateApi.getRoom(status.roomId, signal);
        if (stale()) return;
        if (!next) {
          clearRoom("This group was deleted by its owner.");
          return;
        }
        enterRoom(next, status.isOwner ? "owner" : "member");
        return;
      }

      // The backend reports no room. It can lag right after create/join, so
      // try the just-created room, this browser's cache and the Supabase record.
      const tried = new Set<string>();
      const candidates = [
        () => freshPendingRoomId(),
        () => roomCache.read(forUser)?.roomId || "",
        () => readRecordedRoomId(forUser),
      ];
      for (const candidate of candidates) {
        const roomId = await candidate();
        if (stale()) return;
        if (!roomId || tried.has(roomId)) continue;
        tried.add(roomId);
        if (await verifyAndOpenRoom(roomId, signal)) return;
        if (stale()) return;
      }
      clearRoom();
    },
    [clearRoom, enterRoom, verifyAndOpenRoom],
  );

  /** Refresh with a few retries (used right after mutations). */
  const refreshWithRetry = useCallback(
    async (attempts = 4, delayMs = 700) => {
      for (let i = 0; i < attempts; i++) {
        try {
          await refreshStatus();
          return;
        } catch {
          if (i < attempts - 1) await new Promise((r) => window.setTimeout(r, delayMs));
        }
      }
    },
    [refreshStatus],
  );

  // Initial load for the signed-in user.
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;

    // Show the cached room immediately so a reload does not flash the forms.
    const cached = roomCache.read(userId);
    if (cached) markPendingRoom(cached.roomId);

    void (async () => {
      const profile = await readDelegateProfile(userId, userEmail);
      if (signal.aborted) return;
      setForm((prev) => ({
        ...prev,
        name: prev.name || profile.name,
        phone: prev.phone || profile.phone,
        college: prev.college || profile.college,
      }));
      try {
        await refreshStatus(signal);
      } catch (err) {
        if (isAbortError(err) || signal.aborted) return;
        if (!(err instanceof DelegateApiError && err.code === "unavailable")) {
          setError(errorMessage(err, "Could not read your group status."));
        }
      }
      if (!signal.aborted) setReady(true);
    })();

    return () => controller.abort();
  }, [userId, userEmail, refreshStatus]);

  // While in a room, poll so members notice when the owner deletes it or pays.
  useEffect(() => {
    if (!userId || !membership.roomId) return;
    const controller = new AbortController();
    const tick = async () => {
      if (document.hidden || refreshingRef.current || busyRef.current) return;
      refreshingRef.current = true;
      try {
        await refreshStatus(controller.signal);
      } catch {
        /* transient errors: try again on the next tick */
      } finally {
        refreshingRef.current = false;
      }
    };
    const id = window.setInterval(() => void tick(), delegateConfig.roomPollMs);
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      if (awaitingGatewayRef.current) awaitingGatewayRef.current = false;
      void tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [userId, membership.roomId, refreshStatus]);

  /** Runs one mutation at a time with shared busy/error handling. */
  const run = useCallback(async (action: () => Promise<void>, fallback: string) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err, fallback));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const inRoom = Boolean(membership.roomId);

  const updateField = useCallback((name: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [name]: name === "roomId" ? sanitizeRoomId(value) : value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const validate = useCallback(() => {
    const { errors, cleaned } = validateDetails(form);
    const allErrors: DetailErrors & { roomId?: string } = { ...errors };
    delete allErrors.email;
    if (mode === "join" && !ROOM_ID_PATTERN.test(form.roomId)) {
      allErrors.roomId = `Room code must be exactly ${delegateConfig.roomIdLength} letters/digits.`;
    }
    setFieldErrors(allErrors);
    return Object.keys(allErrors).length ? null : cleaned;
  }, [form, mode]);

  const guardCanJoin = useCallback(() => {
    if (inRoom) {
      setError("You are already in a group. Leave it first.");
      return false;
    }
    if (soloConfirmed) {
      setError("You are already registered as an individual delegate.");
      return false;
    }
    return true;
  }, [inRoom, soloConfirmed]);

  const createRoom = useCallback(
    () =>
      run(async () => {
        if (!guardCanJoin()) return;
        const cleaned = validate();
        if (!cleaned) return;
        try {
          const roomId = await delegateApi.createRoom({
            name: cleaned.name,
            phone: cleaned.phone,
            college: cleaned.college,
          });
          markPendingRoom(roomId);
          // Optimistic: show the room now, then reconcile with the server.
          enterRoom({ roomId, owner: { name: cleaned.name, email: userRef.current.email }, users: [], payment: "none" }, "owner");
          await verifyAndOpenRoom(roomId).catch(() => false);
          window.setTimeout(() => void refreshStatus().catch(() => undefined), 900);
        } catch (err) {
          if (err instanceof DelegateApiError && err.code === "conflict") {
            setNotice("You are already in a group — restoring it…");
            await refreshWithRetry();
            return;
          }
          throw err;
        }
      }, "Failed to create the room. Please try again."),
    [enterRoom, guardCanJoin, refreshStatus, refreshWithRetry, run, validate, verifyAndOpenRoom],
  );

  const joinRoom = useCallback(
    () =>
      run(async () => {
        if (!guardCanJoin()) return;
        const cleaned = validate();
        if (!cleaned) return;
        const typedRoomId = form.roomId;
        try {
          const roomId = await delegateApi.joinRoom({
            name: cleaned.name,
            phone: cleaned.phone,
            college: cleaned.college,
            roomId: typedRoomId,
          });
          markPendingRoom(roomId);
          setMembership({ isOwner: false, isMember: true, roomId });
          roomCache.write({ uid: userRef.current.id, roomId, role: "member" });
          await verifyAndOpenRoom(roomId).catch(() => false);
          window.setTimeout(() => void refreshStatus().catch(() => undefined), 900);
        } catch (err) {
          if (err instanceof DelegateApiError && err.code === "conflict") {
            setNotice("You are already in a group — restoring it…");
            if (!(await verifyAndOpenRoom(typedRoomId).catch(() => false))) {
              await refreshWithRetry();
            }
            return;
          }
          throw err;
        }
      }, "Failed to join the room. Please try again."),
    [form.roomId, guardCanJoin, refreshStatus, refreshWithRetry, run, validate, verifyAndOpenRoom],
  );

  const leaveRoom = useCallback(
    () =>
      run(async () => {
        if (!membership.roomId) return;
        await delegateApi.leaveRoom(membership.roomId);
        clearRoom("You have left the room.");
        await refreshWithRetry();
      }, "Failed to leave the room. Please try again."),
    [clearRoom, membership.roomId, refreshWithRetry, run],
  );

  const deleteRoom = useCallback(
    () =>
      run(async () => {
        if (!membership.roomId || !membership.isOwner) return;
        if (!window.confirm("Delete this room? All members will be removed.")) return;
        await delegateApi.deleteRoom(membership.roomId);
        clearRoom("The room has been deleted.");
        await refreshWithRetry();
      }, "Failed to delete the room. Please try again."),
    [clearRoom, membership.isOwner, membership.roomId, refreshWithRetry, run],
  );

  const pay = useCallback(
    () =>
      run(async () => {
        if (!membership.isOwner || !membership.roomId) {
          setError("Only the room owner can pay for the group.");
          return;
        }
        const roomId = membership.roomId;
        const outcome = await runPayment(() => delegateApi.startGroupPayment(roomId));
        if (outcome === "confirmed") {
          setNotice("Group delegate registration confirmed.");
          await refreshWithRetry();
        } else if (outcome === "new-tab") {
          awaitingGatewayRef.current = true;
          setNotice("Complete the payment in the new tab, then return here — the room updates automatically.");
        }
      }, "Failed to start the payment. Please try again."),
    [membership.isOwner, membership.roomId, refreshWithRetry, run],
  );

  const refreshRoom = useCallback(
    () => run(() => refreshStatus(), "Could not refresh the room."),
    [refreshStatus, run],
  );

  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const copyRoomId = useCallback(async () => {
    if (!membership.roomId) return;
    try {
      await navigator.clipboard.writeText(membership.roomId);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setError("Copy failed. Please copy the room code manually.");
    }
  }, [membership.roomId]);

  const shareRoomId = useCallback(async () => {
    if (!membership.roomId) return;
    const text = `Join my Technika '27 delegate room: ${membership.roomId}`;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Technika '27 delegate room", text });
      } catch {
        /* share sheet dismissed */
      }
      return;
    }
    await copyRoomId();
  }, [copyRoomId, membership.roomId]);

  const phase = authLoading ? "auth" : !user ? "guest" : !ready ? "loading" : "ready";

  const memberCount = useMemo(() => (room ? (room.owner ? 1 : 0) + room.users.length : 0), [room]);

  return {
    phase,
    membership,
    room,
    memberCount,
    roomPaid: groupConfirmed || room?.payment === "confirmed",
    /** Why this user can't buy a delegate pass (e.g. paid alumni); "" if allowed. */
    blocked,
    soloConfirmed,
    mode,
    setMode,
    form,
    fieldErrors,
    busy,
    error,
    notice,
    copied,
    updateField,
    createRoom,
    joinRoom,
    leaveRoom,
    deleteRoom,
    pay,
    refreshRoom,
    copyRoomId,
    shareRoomId,
  };
}
