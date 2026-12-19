"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, Feather, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import { gsap } from "@/lib/gsap";
import { getSupabase } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth-provider";
import { useMagic } from "@/components/experience";
import { AmbientParticles } from "@/components/ornaments";
import styles from "@/components/alumni-registry.module.css";
import ds from "./delegate.module.css";

export function WaxSeal({ small = false }: { small?: boolean }) {
  return (
    <span className={`wax-seal ${styles.seal} ${small ? styles.smallSeal : ""}`} aria-hidden="true">
      <span>T</span>
      <small>XXVII</small>
    </span>
  );
}

function Candle({ className = "" }: { className?: string }) {
  return (
    <div className={`${styles.candle} ${className}`} aria-hidden="true">
      <i className={styles.flame} data-flame />
      <span className={styles.wick} />
      <span className={styles.wax} />
      <span className={styles.candleBase} />
    </div>
  );
}

/** Wooden-rolled parchment used for every delegate form. */
export function Parchment({
  folio,
  page,
  labelledBy,
  children,
}: {
  folio: React.ReactNode;
  page: string;
  labelledBy: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.registrationScroll}>
      <span className={`${styles.scrollRod} ${styles.rodTop}`} data-scroll-rod="top" aria-hidden="true" />
      <section className={`parchment-sheet ${styles.registrationPaper}`} data-parchment aria-labelledby={labelledBy}>
        <div className={styles.paperContent} data-parchment-content>
          <div className={styles.folio}>
            <span>{folio}</span>
            <span>{page}</span>
          </div>
          {children}
        </div>
      </section>
      <span className={`${styles.scrollRod} ${styles.rodBottom}`} data-scroll-rod="bottom" aria-hidden="true" />
    </div>
  );
}

/** The tilted welcome letter on the left of the desk. */
export function Letter({ folio, page, children }: { folio: string; page: string; children: React.ReactNode }) {
  return (
    <div className={styles.welcomeFrame}>
      <article className={`parchment-sheet ${styles.welcomePaper} ${ds.letter}`} data-parchment>
        <div className={styles.paperContent} data-parchment-content>
          <div className={styles.folio}>
            <span>{folio}</span>
            <span>{page}</span>
          </div>
          {children}
          <span className="coffee-ring" aria-hidden="true" />
        </div>
      </article>
      <Candle className={styles.deskCandle} />
    </div>
  );
}

/**
 * Shared shell for the delegate portal: the same great-hall chamber, crest
 * hero, toolbar and writing desk as the Alumni Registry, so every delegate
 * page carries the site's theme.
 */
export function DelegateChamber({
  kicker,
  title,
  emphasis,
  copy,
  volume,
  backHref = "/",
  backLabel = "Return to the castle",
  footnote,
  children,
  after,
}: {
  kicker: string;
  title: string;
  emphasis: string;
  copy: React.ReactNode;
  volume: string;
  backHref?: string;
  backLabel?: string;
  footnote?: string;
  children: React.ReactNode;
  after?: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const { enabled, ready } = useMagic();
  const router = useRouter();
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [authFeedback, setAuthFeedback] = useState("");

  // One-shot unfold, identical in feel to the Alumni Registry entrance.
  useLayoutEffect(() => {
    if (!root.current || !ready) return;
    const node = root.current;
    let entrance: gsap.core.Timeline | undefined;
    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add({ motion: "(prefers-reduced-motion: no-preference)" }, (match) => {
        if (!match.conditions?.motion || !enabled) {
          node.dataset.stage = "still";
          return;
        }
        node.dataset.stage = "unfolding";
        entrance = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            node.dataset.stage = "open";
          },
        });
        entrance
          .fromTo(node.querySelectorAll("[data-intro]"), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1 }, 0)
          .fromTo(node.querySelectorAll("[data-parchment]"), { scaleY: 0.12, rotationX: 14, opacity: 0.35 }, { scaleY: 1, rotationX: 0, opacity: 1, duration: 1.5, stagger: 0.2, clearProps: "transform" }, 0.3)
          .fromTo(node.querySelectorAll("[data-parchment-content]"), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.15, clearProps: "transform" }, 1.3);
        node.querySelectorAll<HTMLElement>("[data-scroll-rod]").forEach((rod) => {
          const distance = (rod.parentElement?.offsetHeight || 0) / 2 - 14;
          entrance?.fromTo(rod, { y: rod.dataset.scrollRod === "top" ? distance : -distance }, { y: 0, duration: 1.7, clearProps: "transform" }, 0.3);
        });
        return () => {
          entrance?.kill();
          node.dataset.stage = "still";
        };
      });
    }, node);
    const visibility = () => {
      node.dataset.hidden = String(document.hidden);
      if (document.hidden) entrance?.pause();
      else entrance?.resume();
    };
    const skipEntrance = () => {
      if (entrance?.isActive()) entrance.progress(1);
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    node.addEventListener("focusin", skipEntrance);
    node.addEventListener("pointerdown", skipEntrance);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      node.removeEventListener("focusin", skipEntrance);
      node.removeEventListener("pointerdown", skipEntrance);
      media.revert();
      context.revert();
    };
  }, [enabled, ready]);

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setAuthFeedback("");
    try {
      const client = getSupabase();
      if (!client) throw new Error("The account service is unavailable. Please try again.");
      const { error } = await client.auth.signOut();
      if (error) throw error;
      router.refresh();
    } catch (error) {
      setAuthFeedback(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const loginHref = `/login?next=${encodeURIComponent(pathname || "/delegate")}`;

  return (
    <div ref={root} className={styles.chamber} data-stage="still">
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.archLines} />
        <AmbientParticles count={16} />
        <Candle className={styles.wallCandleLeft} />
        <Candle className={styles.wallCandleRight} />
      </div>
      <div className="shell">
        <header className={`inner-hero ${styles.hero}`}>
          <div className={`${styles.heroCrest} ${ds.heroSeal}`} data-intro>
            <WaxSeal />
          </div>
          <p className={styles.heroKicker} data-intro>{kicker}</p>
          <h1 data-intro>
            <span>{title}</span> <em>{emphasis}</em>
          </h1>
          <p className={styles.heroCopy} data-intro>{copy}</p>
        </header>
        <div className={styles.toolbar}>
          <Link href={backHref} className={styles.returnLink}>
            <ArrowLeft size={13} />
            {backLabel}
          </Link>
          <span className={styles.volume}>
            {volume} <i>✦</i> VOLUME XXVII
          </span>
          <div className={styles.accountActions}>
            {loading ? (
              <span role="status">Reading your castle key…</span>
            ) : user ? (
              <>
                <span className={styles.signedIn}>
                  <ShieldCheck size={13} />
                  Signed in
                </span>
                <button type="button" onClick={signOut} disabled={signingOut}>
                  <LogOut size={13} />
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </>
            ) : (
              <Link href={loginHref}>
                <LockKeyhole size={13} />
                Sign in
              </Link>
            )}
          </div>
        </div>
        {authFeedback && (
          <p className={styles.authFeedback} role="status">
            {authFeedback}
          </p>
        )}
        <div className={styles.desk}>
          <div className={styles.deskGrid}>{children}</div>
          {footnote && (
            <p className={styles.deskFootnote}>
              <Feather size={12} />
              {footnote}
            </p>
          )}
        </div>
        {after}
      </div>
    </div>
  );
}

/** Inline status line inside a parchment (info / success / warning / error). */
export function ParchmentNotice({
  tone = "info",
  icon,
  children,
  action,
}: {
  tone?: "info" | "success" | "warning" | "error";
  icon: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className={`${styles.profileMessage} ${ds.notice} ${ds[tone]}`} role={tone === "error" ? "alert" : "status"}>
      {icon}
      <span>{children}</span>
      {action}
    </div>
  );
}
