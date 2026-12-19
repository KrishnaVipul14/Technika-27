"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { delegateApi, DelegateApiError, isAbortError } from "@/lib/delegate/api";
import { runPayment } from "@/lib/delegate/payment";
import { readDelegateProfile } from "@/lib/delegate/records";
import type { DelegateDetails, DelegatePaymentStatus } from "@/lib/delegate/status";
import { validateDetails, type DetailErrors } from "./validation";

export type SoloPhase =
  | "auth" // resolving the session
  | "guest" // signed out
  | "loading" // reading profile + delegate status
  | "form" // editing details
  | "review" // details confirmed, ready to pay (or payment pending/failed)
  | "blocked" // can't buy a pass (e.g. paid alumni); see `blocked`
  | "confirmed"; // paid & verified

const EMPTY: DelegateDetails = { name: "", email: "", phone: "", college: "" };

const errorMessage = (error: unknown, fallback: string) =>
  error instanceof DelegateApiError || error instanceof Error ? error.message : fallback;

/**
 * Individual delegate pass: status check, profile prefill, details review and
 * payment. Ported from the Technika 2K25 flow with these fixes:
 *  - one status request instead of two identical ones per load;
 *  - one registration request at payment time (2K25 posted twice);
 *  - requests are aborted on sign-out / unmount, so state never updates late;
 *  - double clicks cannot start two payments;
 *  - status refreshes automatically when the visitor returns from the gateway.
 */
export function useSoloDelegate() {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id || "";
  const userEmail = user?.email || "";

  const [loadedFor, setLoadedFor] = useState("");
  const [details, setDetails] = useState<DelegateDetails>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<DetailErrors>({});
  const [step, setStep] = useState<"form" | "review">("form");
  const [payment, setPayment] = useState<DelegatePaymentStatus>("none");
  const [inGroup, setInGroup] = useState(false);
  const [blocked, setBlocked] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const payingRef = useRef(false);
  const awaitingGatewayRef = useRef(false);
  const userRef = useRef(userId);

  useEffect(() => {
    userRef.current = userId;
  }, [userId]);

  /** Applies a fresh status; returns false if the result is stale. */
  const loadStatus = useCallback(
    async (signal?: AbortSignal) => {
      const forUser = userRef.current;
      const status = await delegateApi.getUserStatus(signal);
      if (signal?.aborted || userRef.current !== forUser) return false;
      setInGroup(Boolean(status.roomId || status.isOwner || status.isMember));
      setBlocked(status.blocked);
      setPayment(status.payment);
      if (status.payment !== "none") setStep("review");
      setDetails((prev) => ({
        name: prev.name || status.details.name || "",
        email: prev.email || status.details.email || "",
        phone: prev.phone || status.details.phone || "",
        college: prev.college || status.details.college || "",
      }));
      return true;
    },
    [],
  );

  // Load profile, delegate status and event registrations for the user.
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    const { signal } = controller;

    void (async () => {
      const profile = await readDelegateProfile(userId, userEmail);
      if (signal.aborted) return;
      setDetails(profile);
      try {
        await loadStatus(signal);
      } catch (err) {
        if (isAbortError(err) || signal.aborted) return;
        // Unconfigured backend is expected before launch: stay on the form.
        if (!(err instanceof DelegateApiError && err.code === "unavailable")) {
          setError(errorMessage(err, "Could not read your delegate status."));
        }
      }
      if (!signal.aborted) setLoadedFor(userId);
    })();

    return () => controller.abort();
  }, [userId, userEmail, loadStatus]);

  const refreshStatus = useCallback(async () => {
    if (!userRef.current || checking) return;
    setChecking(true);
    setError("");
    try {
      await loadStatus();
    } catch (err) {
      setError(errorMessage(err, "Could not refresh your status."));
    } finally {
      setChecking(false);
    }
  }, [checking, loadStatus]);

  // Returning from the payment tab: re-check once the page is visible again.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible" || !awaitingGatewayRef.current) return;
      awaitingGatewayRef.current = false;
      void refreshStatus();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [refreshStatus]);

  const updateField = useCallback((name: keyof DelegateDetails, value: string) => {
    setDetails((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }, []);

  const submitDetails = useCallback(() => {
    setError("");
    if (inGroup) {
      setError("You are already part of a group delegate pass.");
      return;
    }
    const { errors, cleaned } = validateDetails(details, { requireEmail: true });
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    setDetails(cleaned);
    setStep("review");
  }, [details, inGroup]);

  const editDetails = useCallback(() => {
    if (payment === "confirmed") return;
    setStep("form");
    setError("");
  }, [payment]);

  const pay = useCallback(async () => {
    if (payingRef.current) return;
    setError("");
    setNotice("");
    if (!agreed) {
      setError("Please agree to the Terms and Conditions & Refund Policy.");
      return;
    }
    const { errors, cleaned } = validateDetails(details, { requireEmail: true });
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      setStep("form");
      return;
    }
    payingRef.current = true;
    setBusy(true);
    try {
      const outcome = await runPayment(() => delegateApi.startSoloPayment(cleaned));
      if (outcome === "confirmed") {
        await loadStatus();
      } else if (outcome === "new-tab") {
        awaitingGatewayRef.current = true;
        setPayment("pending");
        setNotice("Complete the payment in the new tab, then return here — your status updates automatically.");
      }
    } catch (err) {
      if (err instanceof DelegateApiError && err.code === "conflict") {
        await loadStatus().catch(() => undefined);
      }
      setError(errorMessage(err, "Something went wrong. Please try again."));
    } finally {
      payingRef.current = false;
      setBusy(false);
    }
  }, [agreed, details, loadStatus]);

  const phase: SoloPhase = authLoading
    ? "auth"
    : !user
      ? "guest"
      : loadedFor !== userId
        ? "loading"
        : payment === "confirmed"
          ? "confirmed"
          : blocked
            ? "blocked"
            : step;

  return {
    phase,
    details,
    fieldErrors,
    payment,
    inGroup,
    blocked,
    agreed,
    setAgreed,
    busy,
    checking,
    error,
    notice,
    updateField,
    submitDetails,
    editDetails,
    pay,
    refreshStatus,
  };
}
