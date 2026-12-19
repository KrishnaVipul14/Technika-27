"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, BedDouble, LockKeyhole, ShieldCheck } from "lucide-react";
import { festival } from "@/lib/festival";
import { readAlumniProfile } from "@/lib/alumni-registry";
import {
  ACCOMMODATION_FEE,
  getAccommodationStatus,
  getAccommodationTicket,
  refreshAccommodationPayment,
  registerAccommodation,
  type AccommodationDraft,
  type AccommodationStatus,
} from "@/lib/accommodation";
import { useAuth } from "@/components/auth-provider";
import { BUTTON, FOLIO, Field, INPUT, KICKER, NOTICE, Seal, trackCardSpot } from "./Desk";
import { Ink, Rise, Sheet } from "./Ink";
import { TicketQr } from "./ticket-qr";

const EMPTY: AccommodationDraft = { name: "", phone: "", college: "", preferences: "" };
const FEE = `₹${ACCOMMODATION_FEE.toLocaleString("en-IN")}`;

/** Same coverage as Technika 2K25. */
const COVERAGE = [
  "3 nights of accommodation on or near campus",
  "Food included: breakfast, lunch, snacks and dinner",
  "Beds, pillows, blankets and all basic amenities",
  "Clear check-in and check-out guidance",
  "Directions and campus entry assistance",
  "A dedicated point of contact during your stay",
];

function BookingParchment() {
  const { user, loading } = useAuth();
  const [booking, setBooking] = useState<AccommodationStatus | null>(null);
  const [ticket, setTicket] = useState<{ ticketId: string; qrData: string } | null>(null);
  const [draft, setDraft] = useState<AccommodationDraft>(EMPTY);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Keyed on id/email, not the `user` object (new object on every token refresh).
  const userId = user?.id;
  const userEmail = user?.email ?? "";
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    (async () => {
      try {
        const [status, profile] = await Promise.all([
          getAccommodationStatus(),
          readAlumniProfile(userId, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        const p = profile.status === "ready" ? profile.profile : null;
        const saved = status.status !== "unregistered" ? status.details : undefined;
        setDraft({
          name: saved?.name ?? p?.full_name ?? "",
          phone: saved?.phone ?? p?.phone ?? "",
          college: saved?.college ?? "",
          preferences: saved?.preferences ?? "",
        });
        setBooking(status);
        if (status.status === "confirmed") {
          const ticket = await getAccommodationTicket().catch(() => null);
          if (!controller.signal.aborted && ticket) setTicket(ticket);
        }
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Could not load your booking.");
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
      const result = await registerAccommodation(draft);
      if (result.status === "pending_payment" && result.paymentUrl) {
        window.location.href = result.paymentUrl; // returns to /accommodation
        return;
      }
      setBooking({ status: result.status });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Booking failed. Please try again.");
    }
    setSubmitting(false);
  };

  const refreshPayment = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setError("");
    try {
      const result = await refreshAccommodationPayment();
      if (result.status === "pending_payment" && result.paymentUrl) {
        window.location.href = result.paymentUrl;
        return;
      }
      setBooking((b) => ({
        status: result.status,
        details: b && b.status !== "unregistered" ? b.details : undefined,
        bookingId: result.bookingId,
      }));
      if (result.status === "confirmed") {
        const ticket = await getAccommodationTicket().catch(() => null);
        if (ticket) setTicket(ticket);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not refresh the payment status.");
    }
    setRefreshing(false);
  };

  const set = (key: keyof AccommodationDraft) => (e: { target: { value: string } }) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const confirmed = booking?.status === "confirmed";
  const pending = booking?.status === "pending_payment";
  const hasBooking = pending && !!booking.bookingId;
  const blocked = booking?.status === "unregistered" ? booking.blocked : undefined;
  const formLocked = !user || !booking || confirmed || submitting || hasBooking || !!blocked;

  return (
    <Sheet className="p-6 text-[#eadbc0] sm:p-10">
      <section id="accommodation-booking" aria-labelledby="accommodation-booking-title">
        <p className={KICKER}>The guest ledger</p>
        <h2 id="accommodation-booking-title" className="mt-2 font-serif text-4xl leading-tight text-[#faf2e1] sm:text-5xl">
          {confirmed ? "Your room is ready." : "Reserve your stay."}
        </h2>

        {loading || (user && !booking && !error) ? (
          <p role="status" className={NOTICE}>Checking your booking…</p>
        ) : !user ? (
          <p className={NOTICE}>
            <LockKeyhole size={16} aria-hidden />
            <Link href="/login?next=/accommodation" className="underline underline-offset-4 hover:text-white">
              Sign in to book
            </Link>
          </p>
        ) : confirmed ? (
          <p role="status" className={NOTICE}>
            <ShieldCheck size={16} aria-hidden />
            Accommodation confirmed. Payment received.
          </p>
        ) : blocked ? (
          <p role="status" className={NOTICE}>
            <LockKeyhole size={16} aria-hidden />
            {blocked}
          </p>
        ) : pending ? (
          <p role="status" className={NOTICE}>Payment pending.</p>
        ) : booking?.status === "failed" ? (
          <p role="status" className={NOTICE}>Your last payment didn’t go through. Please try again.</p>
        ) : null}

        {confirmed && ticket && <TicketQr value={ticket.qrData} ticketId={ticket.ticketId} className="mt-5" />}

        <div className="mt-5 font-jakarta text-sm leading-relaxed">
          <p className="text-xl font-semibold text-[#faf2e1]">{FEE} (INR) per person</p>
          <p className="mt-1 text-[#dec59c]">3 nights with meals · inclusive of GST &amp; fees</p>
        </div>

        <form onSubmit={submit}>
          <fieldset disabled={formLocked} className="mt-6 grid gap-4 sm:grid-cols-2">
            <legend className="sr-only">Accommodation booking form</legend>
            <Field id="stay-name" label="Full Name">
              <input id="stay-name" className={INPUT} type="text" required minLength={2} maxLength={120} autoComplete="name" value={draft.name} onChange={set("name")} />
            </Field>
            <Field id="stay-phone" label="Contact Number">
              <input id="stay-phone" className={INPUT} type="tel" required autoComplete="tel" pattern="[0-9+\-\s()]{8,20}" title="10-digit mobile number" value={draft.phone} onChange={set("phone")} />
            </Field>
            <Field id="stay-college" label="College">
              <input id="stay-college" className={INPUT} type="text" required minLength={2} maxLength={120} autoComplete="organization" value={draft.college} onChange={set("college")} />
            </Field>
            <Field id="stay-email" label="Email Address">
              <input id="stay-email" className={INPUT} type="email" readOnly title="Your booking is sent to your account email" value={userEmail} />
            </Field>
            <div className="sm:col-span-2">
              <Field id="stay-preferences" label="Preferences (optional)">
                <textarea
                  id="stay-preferences"
                  className={`${INPUT} min-h-24 resize-y`}
                  maxLength={500}
                  placeholder="Arrival date and time, food preferences, accessibility needs…"
                  value={draft.preferences}
                  onChange={set("preferences")}
                />
              </Field>
            </div>
          </fieldset>

          {error && (
            <p role="alert" className="mt-4 font-jakarta text-sm text-[#ff9aa8]">
              {error}
            </p>
          )}

          {user && booking && !confirmed && !blocked && (hasBooking ? (
            <button type="button" onClick={refreshPayment} disabled={refreshing} className={`mt-6 ${BUTTON}`}>
              {refreshing ? "Checking payment…" : "Refresh payment"}
            </button>
          ) : (
            <button type="submit" disabled={submitting} className={`mt-6 ${BUTTON}`}>
              {submitting ? "Creating booking…" : `Book & pay ${FEE}`}
            </button>
          ))}
        </form>
      </section>
    </Sheet>
  );
}

export function AccommodationDesk() {
  return (
    <div onPointerMove={trackCardSpot} className="mx-auto max-w-6xl px-5 pb-24 sm:px-8">
      <header className="mx-auto max-w-2xl pt-28 text-center sm:pt-36">
        <Rise className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-brand-border bg-brand-soft text-fg-brand shadow-[0_0_32px_-8px_var(--brand)]">
          <BedDouble size={24} strokeWidth={1.2} />
        </Rise>
        <Rise delay={0.08} className="mt-6 flex items-center justify-center gap-3">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-brand/60" />
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.28em] text-fg-brand">
            Technika ’27 · BIT Patna · Guest Quarters
          </p>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-brand/60" />
        </Rise>
        <h1 className="mt-4 font-cinzel text-[clamp(2.2rem,5.2vw,4rem)] font-medium leading-[1.08] tracking-[0.02em] text-[#f7f2e7]">
          <Ink as="span" delay={0.15}>Festival</Ink>{" "}
          <Ink as="span" delay={0.4} className="font-serif italic font-medium text-fg-brand">
            Accommodation
          </Ink>
        </h1>
        <Ink as="p" delay={0.65} className="mx-auto mt-4 max-w-md font-jakarta text-[15px] leading-[1.7] text-zinc-300/90 sm:text-[16px]">
          Share your plans and we will keep a warm bed and a full plate ready for you throughout Technika.
        </Ink>
      </header>

      <Rise className="mt-10 flex items-center border-y border-white/[0.1] py-3.5 font-jakarta text-xs">
        <Link href="/" className="inline-flex items-center gap-1.5 text-zinc-300 transition-colors hover:text-fg-brand">
          <ArrowLeft size={13} />
          Return to the castle
        </Link>
      </Rise>

      <div className="mt-10 grid items-start gap-8 lg:grid-cols-2 lg:gap-10">
        <Sheet className="p-6 text-[#eadbc0] sm:p-10">
          <div className={FOLIO}>
            <span>FOR VISITING WITCHES &amp; WIZARDS</span>
            <span>{festival.dateLabel}</span>
          </div>
          <p className={`mt-6 ${KICKER}`}>What we cover</p>
          <h2 className="mt-2 font-serif text-4xl leading-tight text-[#faf2e1] sm:text-5xl">
            A roof, a feast, a friend.
          </h2>
          <ul className="mt-5 list-disc space-y-2 pl-5 font-serif text-[17px] leading-relaxed">
            {COVERAGE.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="mt-7 flex items-end justify-between gap-4">
            <div className="text-sm">
              <strong className="block font-cinzel text-2xl font-medium text-[#faf2e1]">{FEE}</strong>
              <small className="font-jakarta text-[11px] text-[#dec59c]">per person · 3 nights with meals</small>
            </div>
            <Seal />
          </div>
        </Sheet>

        <BookingParchment />
      </div>
    </div>
  );
}
