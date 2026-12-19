"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowLeft,
  BookOpen,
  LockKeyhole,
  LogOut,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { festival } from "@/lib/festival";
import { getSupabase } from "@/lib/supabase/client";
import {
  alumniIntegrations,
  getAlumniStatus,
  getAlumniTicket,
  readAlumniProfile,
  refreshAlumniPayment,
  registerAlumni,
  type AlumniDraft,
  type AlumniStatus,
} from "@/lib/alumni-registry";
import { useAuth } from "@/components/auth-provider";
import { Ink, Rise, Sheet } from "./Ink";
import { TicketQr } from "./ticket-qr";

export const FOLIO =
  "flex justify-between gap-3 font-jakarta text-[10px] font-semibold uppercase tracking-[0.22em] text-[#e6cfab]";
export const KICKER =
  "font-jakarta text-[11px] font-semibold uppercase tracking-[0.22em] text-[#f0dab4]";
export const INPUT =
  "w-full rounded-lg border border-[#e6c99b]/30 bg-[#291b10]/85 px-3.5 py-2.5 font-jakarta text-[15px] text-[#faf2e1] outline-none transition placeholder:text-[#ccb48f]/65 focus:border-[#f2d6a2] focus:bg-[#332216] disabled:opacity-60 read-only:bg-[#24170e]/65 read-only:text-[#e6d2b0]";

export function Seal({ size = 64 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className={`font-[family-name:var(--font-hand)] grid shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#8e2422,#3a0709_80%)] leading-none text-[#f4dcc0] shadow-[0_3px_8px_rgba(0,0,0,.5),inset_0_-3px_6px_rgba(0,0,0,.35)] ${
        size <= 36 ? "text-xs" : "text-xl"
      }`}
      style={{ width: size, height: size }}
    >
      T’27
    </span>
  );
}

function getCountdownParts() {
  const diff = Math.max(0, new Date(festival.start).getTime() - Date.now());
  const totalSeconds = Math.floor(diff / 1000);
  return [
    { value: Math.floor(totalSeconds / 86400), label: "Days" },
    { value: Math.floor(totalSeconds / 3600) % 24, label: "Hours" },
    { value: Math.floor(totalSeconds / 60) % 60, label: "Mins" },
    { value: totalSeconds % 60, label: "Secs" },
  ];
}

function ReunionCountdown() {
  const [parts, setParts] = useState<ReturnType<typeof getCountdownParts> | null>(
    null,
  );

  useEffect(() => {
    const sync = () => setParts(getCountdownParts());
    const initial = window.setTimeout(sync, 0);
    const id = window.setInterval(sync, 1000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div
      aria-label="Countdown to Technika '27"
      className="rounded-2xl border border-brand-border/60 bg-[#0b0d15]/80 px-5 py-4 backdrop-blur-[4px]"
    >
      <p className="font-jakarta text-[10px] font-semibold uppercase tracking-[0.24em] text-fg-brand">
        Until our paths cross again
      </p>

      <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        {(
          parts ?? [
            { value: null, label: "Days" },
            { value: null, label: "Hours" },
            { value: null, label: "Mins" },
            { value: null, label: "Secs" },
          ]
        ).map((unit) => (
          <div
            key={unit.label}
            className="rounded-xl border border-white/[0.08] bg-black/35 px-2 py-2.5 text-center transition-colors hover:border-brand-border/60"
          >
            <span className="block font-cinzel text-2xl font-medium tracking-tight text-fg-brand tabular-nums sm:text-[1.65rem]">
              {unit.value === null ? "--" : String(unit.value).padStart(2, "0")}
            </span>
            <small className="mt-0.5 block font-jakarta text-[9.5px] uppercase tracking-[0.18em] text-zinc-400">
              {unit.label}
            </small>
          </div>
        ))}
      </div>

      <p className="mt-3 font-jakarta text-[10px] uppercase tracking-[0.2em] text-zinc-400">
        {festival.dateLabel} · {festival.location}
      </p>
    </div>
  );
}

export function trackCardSpot(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-jakarta text-[11.5px] font-semibold tracking-wide text-[#f4e4c7]">
        {label}
      </label>
      {children}
    </div>
  );
}

const EMPTY_DRAFT: AlumniDraft = { name: "", yearOfPassing: "", phone: "", email: "", size: "" };
export const BUTTON =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#f2d6a2]/60 bg-[#7a1f1d] px-5 py-2.5 font-jakarta text-sm font-semibold text-[#faf2e1] transition hover:bg-[#8e2422] disabled:opacity-60";
export const NOTICE =
  "mt-4 flex items-center gap-2 rounded-lg border border-[#e6c99b]/25 bg-[#291b10]/70 px-4 py-3 font-jakarta text-sm font-semibold text-[#f0dfc2]";

function RegistrationParchment() {
  const { user, loading } = useAuth();
  const [reg, setReg] = useState<AlumniStatus | null>(null);
  const [ticket, setTicket] = useState<{ ticketId: string; qrData: string } | null>(null);
  const [draft, setDraft] = useState<AlumniDraft>(EMPTY_DRAFT);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Load the registration (and prefill from the profile) once per signed-in
  // user, i.e. on page load. Keyed on id/email, not the `user` object: Supabase
  // hands out a new object on every token refresh / tab focus, which would
  // re-fetch the status repeatedly and trip the API rate limit.
  const userId = user?.id;
  const userEmail = user?.email ?? "";
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    (async () => {
      try {
        const [status, profile] = await Promise.all([
          getAlumniStatus(),
          readAlumniProfile(userId, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        const p = profile.status === "ready" ? profile.profile : null;
        setDraft({
          ...EMPTY_DRAFT,
          name: p?.full_name ?? "",
          phone: p?.phone ?? "",
          ...(status.status !== "unregistered" && status.details
            ? { ...status.details, size: status.details.size ?? "" }
            : {}),
          // The ticket always goes to the signed-in account's email.
          email: userEmail,
        });
        setReg(status);
        if (status.status === "confirmed") {
          const ticket = await getAlumniTicket().catch(() => null);
          if (!controller.signal.aborted && ticket) setTicket(ticket);
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load your registration.");
      }
    })();
    return () => controller.abort();
  }, [userId, userEmail]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await registerAlumni(draft);
      if (result.status === "pending_payment") {
        window.location.href = result.paymentUrl; // PhonePe; returns to /alumni
        return;
      }
      setReg({ status: "confirmed" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed. Please try again.");
    }
    setSubmitting(false);
  };

  const [refreshing, setRefreshing] = useState(false);
  // Booking exists: the backend syncs the payment with Eventrr (a paid booking
  // is saved as confirmed) and issues a fresh link for an unpaid one.
  const refreshPayment = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      const result = await refreshAlumniPayment();
      if (result.status === "pending_payment" && result.paymentUrl) {
        window.location.href = result.paymentUrl; // PhonePe; returns to /alumni
        return;
      }
      // Keep the saved details; drop the old link, it is no longer valid.
      setReg((r) => {
        const prev = r && r.status !== "unregistered" ? r : undefined;
        return { status: result.status, details: prev?.details, bookingId: result.bookingId ?? prev?.bookingId };
      });
      if (result.status === "confirmed") {
        const ticket = await getAlumniTicket().catch(() => null);
        if (ticket) setTicket(ticket);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not refresh the payment status.");
    }
    setRefreshing(false);
  };

  const set = (key: keyof AlumniDraft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const confirmed = reg?.status === "confirmed";
  const pending = reg?.status === "pending_payment";
  const hasBooking = reg?.status === "pending_payment" && !!reg.bookingId;
  const blocked = reg?.status === "unregistered" ? reg.blocked : undefined;
  const formLocked = !user || !reg || confirmed || submitting || hasBooking || !!blocked;

  return (
    <Sheet className="p-6 text-[#eadbc0] sm:p-10">
      <section id="alumni-registration" aria-labelledby="alumni-registration-title">
        <p className={KICKER}>The registration parchment</p>
        <h2 id="alumni-registration-title" className="mt-2 font-serif text-4xl leading-tight text-[#faf2e1] sm:text-5xl">
          {confirmed ? "Your name is in the ledger." : "Sign the alumni ledger."}
        </h2>

        {loading || (user && !reg && !error) ? (
          <p role="status" className={NOTICE}>Checking your registration…</p>
        ) : !user ? (
          <p className={NOTICE}>
            <LockKeyhole size={16} aria-hidden />
            <Link href="/login?next=/alumni" className="underline underline-offset-4 hover:text-white">
              Sign in to register
            </Link>
          </p>
        ) : confirmed ? (
          <p role="status" className={NOTICE}>
            <ShieldCheck size={16} aria-hidden />
            Registration confirmed. Payment received.
          </p>
        ) : blocked ? (
          <p role="status" className={NOTICE}>
            <LockKeyhole size={16} aria-hidden />
            {blocked}
          </p>
        ) : pending ? (
          <p role="status" className={NOTICE}>
            Payment pending.
          </p>
        ) : reg?.status === "failed" ? (
          <p role="status" className={NOTICE}>Your last payment didn’t go through. Please try again.</p>
        ) : null}

        {confirmed && ticket && <TicketQr value={ticket.qrData} ticketId={ticket.ticketId} className="mt-5" />}

        <div className="mt-5 font-jakarta text-sm leading-relaxed">
          <p className="text-xl font-semibold text-[#faf2e1]">₹1,499 (INR)</p>
          <ul className="mt-2 list-disc pl-5">
            <li>Festival access</li>
            <li>Welcome kit</li>
            <li>Alumni meet/dinner</li>
          </ul>
        </div>

        <form onSubmit={submit}>
          <fieldset disabled={formLocked} className="mt-6 grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Alumni registration form</legend>
            <Field id="alumni-name" label="Full Name">
              <input id="alumni-name" className={INPUT} type="text" required minLength={2} maxLength={120} autoComplete="name" value={draft.name} onChange={set("name")} />
            </Field>
            <Field id="alumni-year" label="Year of Graduation">
              <input id="alumni-year" className={INPUT} type="text" inputMode="numeric" required pattern="(19[5-9]\d|20\d\d)" title="4-digit year, e.g. 2019" maxLength={4} value={draft.yearOfPassing} onChange={set("yearOfPassing")} />
            </Field>
            <Field id="alumni-phone" label="Contact Number">
              <input id="alumni-phone" className={INPUT} type="tel" required autoComplete="tel" pattern="[0-9+\-\s()]{8,20}" title="10-digit mobile number" value={draft.phone} onChange={set("phone")} />
            </Field>
            <Field id="alumni-email" label="Email Address">
              <input id="alumni-email" className={INPUT} type="email" readOnly title="Your ticket is sent to your account email" value={draft.email} />
            </Field>
            <Field id="alumni-size" label="Welcome Kit Size">
              <select id="alumni-size" className={INPUT} required value={draft.size} onChange={set("size")}>
                <option value="">Choose your size</option>
                {alumniIntegrations.merchandise.sizes.map((size) => (
                  <option key={size}>{size}</option>
                ))}
              </select>
            </Field>
          </fieldset>

          {error && (
            <p role="alert" className="mt-4 font-jakarta text-sm text-[#ff9aa8]">
              {error}
            </p>
          )}

          {user && reg && !confirmed && !blocked && (hasBooking ? (
            // Booking exists: only sync the payment / fetch a fresh link.
            <button type="button" onClick={refreshPayment} disabled={refreshing} className={`mt-6 ${BUTTON}`}>
              {refreshing ? "Checking payment…" : "Refresh payment"}
            </button>
          ) : (
            // No booking yet: create one and go to payment.
            <button type="submit" disabled={submitting} className={`mt-6 ${BUTTON}`}>
              {submitting ? "Creating booking…" : pending ? "Create booking · ₹1,499" : "Register & pay ₹1,499"}
            </button>
          ))}
        </form>
      </section>
    </Sheet>
  );
}

export function AlumniDesk() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [authFeedback, setAuthFeedback] = useState("");

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAuthFeedback("");
    try {
      const client = getSupabase();
      if (!client)
        throw new Error(
          "The account service is unavailable. Please try again.",
        );
      const { error } = await client.auth.signOut();
      if (error) throw error;
      router.refresh();
    } catch (error) {
      setAuthFeedback(
        error instanceof Error
          ? error.message
          : "Could not sign out. Please try again.",
      );
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      data-testid="alumni-registry"
      onPointerMove={trackCardSpot}
      className="mx-auto max-w-6xl px-5 pb-8 sm:px-8"
    >
      <header className="mx-auto max-w-2xl pt-28 text-center sm:pt-36">
        <Rise className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-brand-border bg-brand-soft text-fg-brand shadow-[0_0_32px_-8px_var(--brand)]">
          <Shield size={24} strokeWidth={1.2} />
        </Rise>

        <Rise
          delay={0.08}
          className="mt-6 flex items-center justify-center gap-3"
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-brand/60" />
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.28em] text-fg-brand">
            Technika ’27 · BIT Patna · Alumni Affairs
          </p>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-brand/60" />
        </Rise>

        <h1 className="mt-4 font-cinzel text-[clamp(2.2rem,5.2vw,4rem)] font-medium leading-[1.08] tracking-[0.02em] text-[#f7f2e7]">
          <Ink as="span" delay={0.15}>
            The Alumni
          </Ink>{" "}
          <Ink
            as="span"
            delay={0.4}
            className="font-serif italic font-medium text-fg-brand"
          >
            Registry
          </Ink>
        </h1>

        <Ink
          as="p"
          delay={0.65}
          className="mx-auto mt-4 max-w-md font-jakarta text-[15px] leading-[1.7] text-zinc-300/90 sm:text-[16px]"
        >
          Return to the halls that remember your craft and reunite with BIT Patna.
        </Ink>
      </header>

      <Rise className="mt-10 flex flex-wrap items-center justify-between gap-3 border-y border-white/[0.1] py-3.5 font-jakarta text-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-zinc-300 transition-colors hover:text-fg-brand"
        >
          <ArrowLeft size={13} />
          Return to the castle
        </Link>
        <span className="hidden text-[10.5px] font-semibold uppercase tracking-[0.24em] text-zinc-400 md:block">
          The Hall of Legacies · Volume XXVII
        </span>
        <div className="flex items-center gap-3 text-zinc-300">
          {loading ? (
            <span role="status" className="text-zinc-400">
              Checking account…
            </span>
          ) : user ? (
            <>
              <span className="inline-flex items-center gap-1.5 text-fg-brand">
                <ShieldCheck size={13} />
                Signed in
              </span>
              <button
                type="button"
                onClick={signOut}
                disabled={signingOut}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-fg-brand disabled:opacity-50"
              >
                <LogOut size={13} />
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-fg-brand"
            >
              <LockKeyhole size={13} />
              Sign in
            </Link>
          )}
        </div>
      </Rise>
      {authFeedback && (
        <p role="status" className="mt-3 font-jakarta text-sm text-[#ff9aa8]">
          {authFeedback}
        </p>
      )}

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <div>
          <Sheet className="p-6 text-[#eadbc0] sm:p-10">
            <div className={FOLIO}>
              <span>BY OWL POST · FOR OLD FRIENDS</span>
              <span>I / XXVII</span>
            </div>
            <span aria-hidden className="mt-5 block text-3xl text-[#f0dab4]">
              ✧
            </span>
            <p className={`mt-2 ${KICKER}`}>A letter from your alma mater</p>
            <Ink
              as="h2"
              delay={0.2}
              className="mt-2 font-serif text-4xl leading-tight text-[#faf2e1] sm:text-5xl"
            >
              A place in these halls. Always yours.
            </Ink>
            <Ink
              as="p"
              delay={0.55}
              speed={0.018}
              className="mt-5 font-serif text-xl font-medium text-[#faf2e1]"
            >
              Dear old friend,
            </Ink>
            <Ink
              as="p"
              delay={0.7}
              speed={0.018}
              className="mt-3 font-serif text-[17.5px] leading-relaxed text-[#eadbc0]"
            >
              These halls still hold the late-night builds, friendships, and
              breakthroughs that shaped Technika. As a new chapter opens at BIT
              Patna, we welcome you back to reconnect and inspire the next
              batch.
            </Ink>
            <Ink
              as="p"
              delay={1.4}
              speed={0.03}
              className="mt-5 border-l-2 border-[#e6c99b]/45 pl-4 font-serif text-lg italic text-[#f2ddb8]"
            >
              “Once part of the story. Always part of the magic.”
            </Ink>
            <div className="mt-7 flex items-end justify-between gap-4">
              <div className="text-sm text-[#eadbc0]">
                <span className="block font-serif text-[#dec59c]">
                  With fond memories,
                </span>
                <strong className="block font-cinzel text-lg font-medium text-[#faf2e1]">
                  Technika ’27
                </strong>
                <small className="font-jakarta text-[11px] text-[#dec59c]">
                  The alumni chapter · BIT Patna
                </small>
              </div>
              <Seal />
            </div>
            <div className="mt-6 h-px bg-gradient-to-r from-transparent via-[#e6c99b]/35 to-transparent" />
            <Link
              href="#memories"
              className="mt-5 inline-flex items-center gap-2 font-jakarta text-[12.5px] font-medium text-[#f2ddb8] underline-offset-4 transition-colors hover:text-white hover:underline"
            >
              <BookOpen size={15} />
              Open the Pensieve
              <ArrowDown size={14} />
            </Link>
            <span
              aria-hidden
              className="absolute -bottom-3 right-8 h-16 w-16 rounded-full border-[5px] border-[#e6c99b]/15"
            />
          </Sheet>

          <Rise className="mt-6">
            <ReunionCountdown />
          </Rise>
        </div>

        <RegistrationParchment />
      </div>
    </div>
  );
}
