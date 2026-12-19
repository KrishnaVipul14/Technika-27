"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { Flame } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { isEmailConfirmed } from "@/lib/auth/session-state";
import { isBitMesraEmail } from "@/lib/bit-email";
import { getRegistrationStatus, registerForEvent } from "@/lib/event-registration";
import type { EventData } from "@/lib/events-data";
import styles from "./events-experience.module.css";

type RegistrationState = Awaited<ReturnType<typeof getRegistrationStatus>>;

const RegistrationContext = createContext<{
  data: RegistrationState | null;
  register: (slug: string) => Promise<void>;
}>({ data: null, register: async () => {} });

export function EventRegistrationProvider({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const userId = user && isEmailConfirmed(user) ? user.id : null;

  return (
    <RegistrationSession
      key={userId ?? "visitor"}
      userId={userId}
      checkingAccount={loading}
      bitStudent={Boolean(userId && isBitMesraEmail(user?.email))}
    >
      {children}
    </RegistrationSession>
  );
}

function RegistrationSession({ userId, checkingAccount, bitStudent, children }: {
  userId: string | null;
  checkingAccount: boolean;
  bitStudent: boolean;
  children: ReactNode;
}) {
  const [data, setData] = useState<RegistrationState | null>(null);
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

  async function register(slug: string) {
    if (!userId || !data?.eligible) return;
    const { status } = await registerForEvent(userId, slug);
    setData((current) => current && { ...current, events: { ...current.events, [slug]: status } });
  }

  return (
    <RegistrationContext.Provider value={{ data, register }}>
      <div className={styles.registrationNotice}>
        {checkingAccount ? <p role="status">Checking your account…</p> : !userId ? (
          <p><Link href="/login?next=/events">Sign in</Link> to register free with a verified BIT Patna student account or a confirmed alumni or delegate pass.</p>
        ) : error ? (
          <p role="status">
            Could not load event registration.{" "}
            <button type="button" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>
              Try again
            </button>
          </p>
        ) : !data ? <p role="status">Checking event registration…</p> : data.eligible ? (
          <p>{bitStudent ? "Free registration is open for your BIT Patna student account." : "Free event registration is open for your account."}</p>
        ) : (
          <p>Free registration requires a verified BIT Patna student account or a confirmed alumni or delegate pass.</p>
        )}
      </div>
      {children}
    </RegistrationContext.Provider>
  );
}

export function EventRegistration({ event }: { event: EventData }) {
  const { data, register } = useContext(RegistrationContext);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setPending(true);
    setError("");
    try {
      await register(event.slug);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not register. Please try again.");
    } finally {
      setPending(false);
    }
  }

  const confirmed = data?.events[event.slug] === "confirmed";

  return (
    <div className={styles.registrationActions}>
      {confirmed ? <span role="status">Registered</span> : data?.eligible && (
        <button type="button" className={styles.registerLink} disabled={pending} onClick={submit} aria-label={pending ? "Registering…" : `Register free for ${event.name}`}>
          {pending ? "Registering…" : "Register free"}
          <span className={styles.seal} aria-hidden="true"><Flame size={19} /></span>
        </button>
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
