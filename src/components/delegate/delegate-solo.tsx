"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Feather,
  Loader2,
  LockKeyhole,
  PenLine,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Divider } from "@/components/ornaments";
import styles from "@/components/alumni-registry.module.css";
import type { DelegateDetails } from "@/lib/delegate/status";
import { DelegateChamber, Letter, Parchment, ParchmentNotice, WaxSeal } from "./delegate-chamber";
import { FeeLedger } from "./fee-ledger";
import { DelegateTicket } from "./delegate-ticket";
import { useSoloDelegate } from "./use-solo-delegate";
import { sanitizePhoneInput, sanitizeTextInput } from "./validation";
import ds from "./delegate.module.css";

const FIELDS: Array<{
  name: Exclude<keyof DelegateDetails, "email">;
  label: string;
  placeholder: string;
  autoComplete: string;
  type?: string;
  inputMode?: "numeric" | "tel" | "text";
  full?: boolean;
}> = [
  { name: "name", label: "Full Name", placeholder: "As written on your college ID", autoComplete: "name", full: true },
  { name: "phone", label: "Contact Number", placeholder: "e.g. +91 98765 43210", autoComplete: "tel", type: "tel", inputMode: "tel" },
  { name: "college", label: "College / Institute", placeholder: "Your academy of study", autoComplete: "organization" },
];

function SoloParchment() {
  const solo = useSoloDelegate();
  const pathname = usePathname();
  const { phase, details, fieldErrors, payment } = solo;
  const busy = solo.busy || phase === "loading" || phase === "auth";

  return (
    <Parchment
      folio={<><Feather size={13} /> THE DELEGATE PARCHMENT</>}
      page="II / XXVII"
      labelledBy="solo-delegate-title"
    >
      <div className={styles.formHeading}>
        <div>
          <p className={styles.letterKicker}>Individual delegate pass</p>
          <h2 id="solo-delegate-title">
            Claim your <em>seat.</em>
          </h2>
        </div>
        <ScrollText size={32} strokeWidth={1} aria-hidden="true" />
      </div>

      {phase === "auth" || phase === "loading" ? (
        <ParchmentNotice icon={<Loader2 size={15} className={ds.spin} />}>
          {phase === "auth" ? "Reading your castle key…" : "Consulting the delegate ledger…"}
        </ParchmentNotice>
      ) : phase === "guest" ? (
        <ParchmentNotice
          icon={<LockKeyhole size={15} />}
          action={<Link href={`/login?next=${encodeURIComponent(pathname)}`}><LockKeyhole size={13} />Sign in</Link>}
        >
          Sign in with your verified account to register as a delegate.
        </ParchmentNotice>
      ) : phase === "blocked" ? (
        <ParchmentNotice tone="info" icon={<ShieldCheck size={15} />}>
          {solo.blocked}
        </ParchmentNotice>
      ) : phase === "confirmed" ? (
        <>
          <div className={ds.confirmed}>
            <WaxSeal />
            <div className={ds.confirmedStamp}>PAID &amp; VERIFIED</div>
            <p>Your delegate pass is sealed. We look forward to welcoming you at BIT Patna.</p>
          </div>
          <DelegateTicket />
          <dl className={ds.detailList}>
            <div><dt>Name</dt><dd>{details.name}</dd></div>
            <div><dt>Email</dt><dd>{details.email}</dd></div>
            <div><dt>Phone</dt><dd>{details.phone}</dd></div>
            {details.college && <div><dt>Institute</dt><dd>{details.college}</dd></div>}
          </dl>
        </>
      ) : (
        <>
          {solo.inGroup && (
            <ParchmentNotice
              tone="warning"
              icon={<Users size={15} />}
              action={<Link href="/delegate-group-registration">View group</Link>}
            >
              You are already part of a group delegate pass, so an individual pass is not needed.
            </ParchmentNotice>
          )}
          {payment === "pending" && (
            <ParchmentNotice tone="warning" icon={<AlertTriangle size={15} />}>
              Your payment is pending. Complete it, or refresh your status once paid.
            </ParchmentNotice>
          )}
          {payment === "failed" && (
            <ParchmentNotice tone="error" icon={<AlertTriangle size={15} />}>
              Your last payment did not go through. You can try again below.
            </ParchmentNotice>
          )}

          {phase === "form" ? (
            <form
              aria-label="Delegate details"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                solo.submitDetails();
              }}
            >
              <p className={styles.formIntro}>
                Confirm the details for your pass. They are pre-filled from your profile where available.
              </p>
              <div className={styles.fields}>
                <div className={`${styles.field} ${styles.fullField}`}>
                  <div className={styles.fieldLabel}>
                    <label htmlFor="solo-email">Email Address</label>
                    <small><LockKeyhole size={10} />Account record</small>
                  </div>
                  <input id="solo-email" type="email" value={details.email} readOnly autoComplete="email" />
                  {fieldErrors.email && <p className={ds.fieldError}>{fieldErrors.email}</p>}
                </div>
                {FIELDS.map((field) => (
                  <div key={field.name} className={`${styles.field} ${field.full ? styles.fullField : ""}`}>
                    <div className={styles.fieldLabel}>
                      <label htmlFor={`solo-${field.name}`}>{field.label}</label>
                    </div>
                    <input
                      id={`solo-${field.name}`}
                      name={field.name}
                      type={field.type || "text"}
                      inputMode={field.inputMode}
                      autoComplete={field.autoComplete}
                      placeholder={field.placeholder}
                      maxLength={field.name === "phone" ? 25 : field.name === "name" ? 80 : 160}
                      value={details[field.name]}
                      onChange={(e) =>
                        solo.updateField(
                          field.name,
                          field.name === "phone"
                            ? sanitizePhoneInput(e.target.value)
                            : sanitizeTextInput(e.target.value, field.name),
                        )
                      }
                      aria-invalid={Boolean(fieldErrors[field.name])}
                      aria-describedby={fieldErrors[field.name] ? `solo-${field.name}-error` : undefined}
                      disabled={busy || solo.inGroup}
                      required
                    />
                    {fieldErrors[field.name] && (
                      <p id={`solo-${field.name}-error`} className={ds.fieldError}>
                        {fieldErrors[field.name]}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              <button className={styles.waxButton} type="submit" disabled={busy || solo.inGroup}>
                <WaxSeal small />
                <span>REVIEW MY PASS</span>
                <PenLine size={15} aria-hidden="true" />
              </button>
            </form>
          ) : (
            <>
              <dl className={ds.detailList}>
                <div><dt>Name</dt><dd>{details.name}</dd></div>
                <div><dt>Email</dt><dd>{details.email}</dd></div>
                <div><dt>Phone</dt><dd>{details.phone}</dd></div>
                <div><dt>Institute</dt><dd>{details.college}</dd></div>
              </dl>
              <FeeLedger />
              <label className={ds.checkRow}>
                <input
                  type="checkbox"
                  checked={solo.agreed}
                  onChange={(e) => solo.setAgreed(e.target.checked)}
                  disabled={solo.busy}
                />
                <span>
                  I agree to the <Link href="/terms-conditions">Terms and Conditions</Link> &amp;{" "}
                  <Link href="/terms-conditions">Refund Policy</Link>.
                </span>
              </label>
              <button className={styles.waxButton} type="button" onClick={() => void solo.pay()} disabled={solo.busy || solo.inGroup}>
                <WaxSeal small />
                <span>{solo.busy ? "OPENING THE GRINGOTTS VAULT…" : payment === "failed" ? "TRY PAYMENT AGAIN" : "PROCEED TO PAY"}</span>
                {solo.busy ? <Loader2 size={15} className={ds.spin} aria-hidden="true" /> : <ShieldCheck size={15} aria-hidden="true" />}
              </button>
              <div className={ds.secondaryRow}>
                <button type="button" className={ds.linkButton} onClick={solo.editDetails} disabled={solo.busy}>
                  <PenLine size={13} /> Edit details
                </button>
                <button type="button" className={ds.linkButton} onClick={() => void solo.refreshStatus()} disabled={solo.checking}>
                  <RotateCcw size={13} className={solo.checking ? ds.spin : undefined} />
                  {solo.checking ? "Checking…" : "Refresh status"}
                </button>
              </div>
            </>
          )}
        </>
      )}

      {solo.notice && (
        <ParchmentNotice tone="info" icon={<BookOpen size={15} />}>{solo.notice}</ParchmentNotice>
      )}
      {solo.error && (
        <ParchmentNotice tone="error" icon={<AlertTriangle size={15} />}>{solo.error}</ParchmentNotice>
      )}
      <p className={styles.privacyNote}>
        Payments are processed by our payment partner. Your pass is confirmed only after verification.
      </p>
    </Parchment>
  );
}

export function DelegateSolo() {
  const { user } = useAuth();
  return (
    <DelegateChamber
      kicker="TECHNIKA ’27 · BIT PATNA · DELEGATE ENCLAVE"
      title="Delegate"
      emphasis="Registration"
      copy={<>Your name, your seal, your seat at the conclave.<br />One pass for every trial, pronite and night of magic.</>}
      volume="THE INDIVIDUAL DELEGATE"
      backHref="/delegate"
      backLabel="Return to the enclave"
      footnote="Travelling with friends? A group pass keeps your contingent together."
    >
      <div className={styles.welcomeStack}>
        <Letter folio="BY OWL POST · FOR VISITING SCHOLARS" page="I / XXVII">
          <p className={ds.letterLead}>How your pass is sealed</p>
          <h2 className={ds.letterTitle}>
            Three quills.<br /><em>One passage.</em>
          </h2>
          <ol className={ds.stepList}>
            <li><strong>Sign in</strong> with the account you will carry to the festival.</li>
            <li><strong>Confirm your details</strong> — your name and institute appear on your pass.</li>
            <li><strong>Pay securely</strong> and receive your verified delegate seal.</li>
          </ol>
          <FeeLedger total={false} />
          <Divider />
          <Link href="/delegate-group-registration" className={styles.pensieveLink}>
            <Users size={15} /> Registering a contingent? Create a group room
          </Link>
        </Letter>
      </div>
      {/* Keyed by account so a sign-out or account switch clears every draft. */}
      <SoloParchment key={user?.id || "guest"} />
    </DelegateChamber>
  );
}

