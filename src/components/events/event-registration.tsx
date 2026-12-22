"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Flame } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { isEmailConfirmed } from "@/lib/auth/session-state";
import { getSupabase } from "@/lib/supabase/client";
import { getRegistrationStatus, registerForEvent, type RegistrationStatus } from "@/lib/event-registration";
import type { EventData } from "@/lib/events-data";
import { INPUT_LIMITS, isValidName, isValidPhone, normalizePhone } from "@/lib/input-safety";
import styles from "./events-experience.module.css";

type Details = { name: string; phone: string };

const RegistrationContext = createContext<{
  data: RegistrationStatus | null;
  signedOut: boolean;
  /** Name + phone saved at signup, used so paid events don't ask again. */
  contact: Details;
  register: (slug: string, details?: Details) => Promise<void>;
}>({ data: null, signedOut: false, contact: { name: "", phone: "" }, register: async () => {} });

export function EventRegistrationProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const userId = user && isEmailConfirmed(user) ? user.id : null;
  const meta = user?.user_metadata;
  const defaultContact = {
    name: String(meta?.full_name || meta?.display_name || meta?.name || ""),
    phone: String(meta?.phone || ""),
  };

  return (
    <RegistrationSession key={userId ?? "visitor"} userId={userId} checkingAccount={loading} defaultContact={defaultContact}>
      {children}
    </RegistrationSession>
  );
}

function RegistrationSession({ userId, checkingAccount, defaultContact, children }: {
  userId: string | null;
  checkingAccount: boolean;
  defaultContact: Details;
  children: ReactNode;
}) {
  const [data, setData] = useState<RegistrationStatus | null>(null);
  const [profile, setProfile] = useState<Partial<Details>>({});
  const contact = {
    name: profile.name?.trim() || defaultContact.name,
    phone: profile.phone?.trim() || defaultContact.phone,
  };

  // The profiles row (filled at signup) is the source of truth for name + phone.
  useEffect(() => {
    if (!userId) return;
    let active = true;
    void getSupabase()
      ?.from("profiles")
      .select("full_name, phone")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data: row }) => {
        if (active && row) setProfile({ name: row.full_name ?? "", phone: row.phone ?? "" });
      });
    return () => {
      active = false;
    };
  }, [userId]);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    getRegistrationStatus(userId, controller.signal)
      .then((status) => {
        if (!controller.signal.aborted) setData(status);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [userId, attempt]);

  async function register(slug: string, details?: Details) {
    if (!userId) return;
    const result = await registerForEvent(userId, slug, details);
    if (result.status === "pending_payment") {
      window.location.assign(result.paymentUrl);
      return;
    }
    setData((current) => current && { ...current, events: { ...current.events, [slug]: result.status } });
  }

  return (
    <RegistrationContext.Provider value={{ data, signedOut: !checkingAccount && !userId, contact, register }}>
      <div className={styles.registrationNotice}>
        {checkingAccount ? <p role="status">Checking your account…</p> : !userId ? (
          <p>
            <Link href="/login?next=/events">Sign in</Link> to register. BIT Patna students register free; alumni and
            delegate pass holders get solo events free.
          </p>
        ) : error ? (
          <p role="status">
            Could not load event registration.{" "}
            <button type="button" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>
              Try again
            </button>
          </p>
        ) : !data ? <p role="status">Checking event registration…</p> : data.access === "all" ? (
          <p>Every event is free for your BIT Patna student account.</p>
        ) : data.access === "solo" ? (
          <p>Your pass makes solo events free. Other events show their fee.</p>
        ) : (
          <p>
            Each event shows its fee. A <Link href="/delegate">delegate pass</Link> makes solo events free.
          </p>
        )}
      </div>
      {children}
    </RegistrationContext.Provider>
  );
}

const inr = (rupees: number) => `₹${rupees.toLocaleString("en-IN")}`;

export function EventRegistration({ event }: { event: EventData }) {
  const { data, signedOut, contact, register } = useContext(RegistrationContext);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Details | null>(null);

  const status = data?.events[event.slug];
  // Older backends send only `eligible` (free for everyone eligible).
  const fee = data?.fees ? data.fees[event.slug] : data?.eligible ? 0 : undefined;
  const confirmed = status === "confirmed";
  const awaitingPayment = status === "pending_payment";

  async function submit(details?: Details) {
    setPending(true);
    setError("");
    try {
      await register(event.slug, details);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not register. Please try again.");
      // Saved details were rejected: let the user fix them.
      if (details) setForm((open) => open ?? details);
    } finally {
      setPending(false);
    }
  }

  function submitForm(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const details = { name: form.name.trim(), phone: normalizePhone(form.phone) };
    if (!isValidName(details.name)) return setError("Please enter your full name.");
    if (!isValidPhone(details.phone)) return setError("Please enter a valid phone number.");
    void submit(details);
  }

  // Free: one click. Pending payment: resume it. Paid: use the signup name +
  // phone; only ask when they are missing or invalid.
  function onRegister() {
    if (fee === 0 || awaitingPayment) return void submit();
    const saved = { name: contact.name.trim(), phone: normalizePhone(contact.phone) };
    if (isValidName(saved.name) && isValidPhone(saved.phone)) return void submit(saved);
    setForm({ name: contact.name, phone: contact.phone });
  }
  const label = pending
    ? "Please wait…"
    : awaitingPayment
      ? "Complete payment"
      : fee === 0
        ? "Register free"
        : `Register · ${inr(fee ?? 0)}`;

  return (
    <div className={styles.registrationActions}>
      {confirmed ? <span role="status">Registered</span> : fee !== undefined && !form && (
        <button type="button" className={styles.registerLink} disabled={pending} onClick={onRegister} aria-label={`${label}: ${event.name}`}>
          {label}
          <span className={styles.seal} aria-hidden="true"><Flame size={19} /></span>
        </button>
      )}
      {signedOut && !event.externalRegistrationUrl && (
        <Link href="/login?next=/events" className={styles.registerLink} aria-label={`Sign in to register: ${event.name}`}>
          Sign in to register
          <span className={styles.seal} aria-hidden="true"><Flame size={19} /></span>
        </Link>
      )}
      {data && !confirmed && fee === undefined && !event.externalRegistrationUrl && <span>Registration opening soon</span>}
      {form && !confirmed && (
        <form className={styles.payForm} onSubmit={submitForm}>
          <input
            aria-label="Your name"
            placeholder="Your name"
            autoComplete="name"
            maxLength={INPUT_LIMITS.name}
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            aria-label="Phone number"
            placeholder="Phone number"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            maxLength={INPUT_LIMITS.phone}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
          <button type="submit" className={styles.registerLink} disabled={pending}>
            {pending ? "Please wait…" : `Pay ${inr(fee ?? 0)}`}
            <span className={styles.seal} aria-hidden="true"><Flame size={19} /></span>
          </button>
          <button type="button" onClick={() => { setForm(null); setError(""); }} disabled={pending}>
            Cancel
          </button>
        </form>
      )}
      {event.externalRegistrationUrl && (
        <a href={event.externalRegistrationUrl} target="_blank" rel="noopener noreferrer" className={styles.registerLink}>
          Register on Unstop
          <span className={styles.seal} aria-hidden="true"><Flame size={19} /></span>
        </a>
      )}
      {error && !confirmed && <p role="alert">{error}</p>}
    </div>
  );
}
