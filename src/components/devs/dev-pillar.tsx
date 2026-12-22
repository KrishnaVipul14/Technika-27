"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, RefObject } from "react";
import type Lenis from "lenis";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ScrollTrigger } from "@/lib/gsap";
import { getLogoPalette } from "@/components/dynamic-loading/house-palette";
import type { Developer } from "@/lib/developers";
import { DeveloperCard } from "./developer-card";
import { PillarSparks } from "./pillar-sparks";

/*
 * A scroll-driven pillar of round developer cards.
 * The section is `n × 100svh` tall and its stage is sticky, so every developer
 * owns one screen of scroll. Cards are positioned on a helix around a light
 * beam; scrolling turns the helix (step = 360° / n) and brings the next card
 * to the front. Transforms are written straight to the DOM, so React only
 * re-renders when the front card changes.
 */

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--dev-top)]";

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/** The front card rests for the middle 40% of its segment, then the pillar turns. */
const dwell = (f: number) => {
  const t = clamp((f - 0.3) / 0.4, 0, 1);
  return t * t * (3 - 2 * t);
};

/*
 * Scroll timeline, in screens (u). The section is n screens tall and
 * developer i rests at the front at u = i + 0.5, so the first one is
 * already facing you when the pillar lands.
 */
function scrollToU(
  st: ScrollTrigger,
  u: number,
  n: number,
  reduced: boolean,
  duration = 1.2,
) {
  const top = st.start + ((st.end - st.start) * u) / n;
  const lenis = (window as unknown as { lenis?: Lenis }).lenis;
  if (lenis) lenis.scrollTo(top, { duration, immediate: reduced });
  else window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
}

const pad = (n: number) => String(n).padStart(2, "0");

const houseVars = (dev: Developer, fallback: string) => {
  const p = getLogoPalette(dev.house ?? fallback);
  return {
    "--dev-top": p.top,
    "--dev-mid": p.mid,
    "--dev-bot": p.bottom,
  } as CSSProperties;
};

export function DevPillar({
  devs,
  house,
}: {
  devs: Developer[];
  /** The visitor's house, used for developers without one. */
  house: string;
}) {
  const n = devs.length;
  const reduced = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const trigger = useRef<ScrollTrigger | null>(null);
  const activeRef = useRef(0);
  /** How far the drawn pillar lags the scroll, i.e. how fast it is turning. */
  const speed = useRef(0);
  const columnRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || n === 0) return undefined;

    const step = (Math.PI * 2) / n;
    // Cards further than half the pillar away fade out instead of wrapping round.
    const reach = (n - 1) / 2;
    let radius = 0;
    let rise = 0;
    let fit = 1;
    let u = 0; // timeline position that is drawn
    let target = 0; // where the scroll says the timeline should be
    let frame = 0;
    let last = 0;
    // Last values written per card, so unchanged styles are never touched again.
    const blurs: string[] = [];
    const layers: string[] = [];
    const glowOps: string[] = [];
    const glows: (HTMLElement | null)[] = [];
    const shades: (HTMLElement | null)[] = [];

    const measure = () => {
      radius = Math.min(window.innerWidth * 0.34, 380);
      rise = Math.min(window.innerHeight * 0.085, 78);
      // Shrink the cards on short screens so the front one always fits.
      let tallest = 0;
      for (const el of slots.current) {
        if (!el) continue;
        tallest = Math.max(tallest, el.offsetHeight);
        el.style.marginTop = `${-el.offsetHeight / 2}px`;
      }
      slots.current.forEach((el, i) => {
        shades[i] = el?.querySelector<HTMLElement>("[data-shade]") ?? null;
        glows[i] = el?.querySelector<HTMLElement>("[data-glow]") ?? null;
      });
      fit = tallest ? Math.min(1, (window.innerHeight * 0.68) / tallest) : 1;
    };

    const paint = () => {
      const t = clamp(u - 0.5, 0, n - 1);
      const base = Math.floor(t);
      const x = reduced
        ? Math.round(t)
        : Math.min(base + dwell(t - base), n - 1);

      // While the pillar turns, cards lean into the swing and dip slightly.
      const lag = reduced ? 0 : clamp(target - u, -0.6, 0.6);
      speed.current = Math.abs(lag);
      const lean = `rotateY(${-lag * 22}deg) rotateZ(${lag * 2.5}deg) scale(${1 - Math.abs(lag) * 0.08})`;
      const column = columnRef.current;
      if (column) column.style.transform = `rotateY(${(-x * 360) / n}deg)`;

      for (let i = 0; i < n; i++) {
        const el = slots.current[i];
        if (!el) continue;
        const d = i - x;
        const a = d * step;
        const sin = Math.sin(a);
        const cos = Math.cos(a);
        const depth = (cos + 1) / 2; // 1 = front, 0 = back
        const fade = 1 - clamp(Math.abs(d) - reach, 0, 1);
        const opacity = (0.16 + 0.84 * depth * depth) * fade;
        const scale = (0.6 + 0.4 * depth ** 1.4) * fit;
        // Three fixed blur levels: a card is re-rasterised at most twice per turn,
        // not on every frame. Filters flatten 3D children, so the front card
        // (which tilts and flips) gets none.
        const blur =
          depth > 0.97 ? "none" : depth > 0.5 ? "blur(1.5px)" : "blur(4px)";

        el.style.transform = `translate3d(${sin * radius}px, ${d * rise}px, ${(cos - 1) * radius}px) rotateY(${(a * 180 * 0.35) / Math.PI}deg) scale(${scale}) ${lean}`;
        el.style.opacity = String(opacity);
        // Stacking and visibility only change when a card crosses the column.
        const layer = `${Math.round(depth * 20)}|${opacity < 0.01}`;
        if (layers[i] !== layer) {
          layers[i] = layer;
          el.style.zIndex = String(Math.round(depth * 20) * 5);
          el.style.visibility = opacity < 0.01 ? "hidden" : "visible";
        }
        // Glow and dimming are plain opacity on their own layers (compositor only).
        const glowOp = (clamp((depth - 0.9) * 10, 0, 1) * 0.45).toFixed(2);
        const glow = glows[i];
        if (glow && glowOps[i] !== glowOp) {
          glowOps[i] = glowOp;
          glow.style.opacity = glowOp;
        }
        const shade = shades[i];
        if (shade) shade.style.opacity = String((1 - depth) * 0.65);
        if (blurs[i] !== blur) {
          blurs[i] = blur;
          el.style.filter = blur;
        }
      }

      const index = Math.round(x);
      if (index !== activeRef.current) {
        activeRef.current = index;
        setActive(index);
      }
    };

    // Ease the drawn position towards the scroll position, independent of frame rate.
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      u += (target - u) * (1 - Math.exp(-dt * 7));
      if (Math.abs(target - u) < 0.0005) {
        u = target;
        frame = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
      paint();
    };

    const update = (progress: number, instant = false) => {
      target = progress * n;
      if (reduced || instant) {
        u = target;
        paint();
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    // When scrolling stops between two developers, finish the turn to the nearest one.
    let idle = 0;
    let touching = false;
    const snap = () => {
      const t = st.progress * n - 0.5;
      const f = t - Math.floor(t);
      if (touching || t <= 0 || t >= n - 1 || f <= 0.3 || f >= 0.7) return;
      scrollToU(st, Math.round(t) + 0.5, n, reduced, 0.8);
    };
    const queueSnap = () => {
      window.clearTimeout(idle);
      if (!reduced) idle = window.setTimeout(snap, 180);
    };
    const onTouchStart = () => {
      touching = true;
      window.clearTimeout(idle);
    };
    const onTouchEnd = () => {
      touching = false;
      queueSnap();
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });

    measure();
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        update(self.progress);
        queueSnap();
      },
      onRefresh: (self) => {
        measure();
        paint();
        update(self.progress);
      },
    });
    trigger.current = st;
    update(st.progress, true);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(idle);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
      st.kill();
      trigger.current = null;
    };
  }, [n, reduced]);

  const goTo = useCallback(
    (i: number) => {
      if (trigger.current) scrollToU(trigger.current, i + 0.5, n, reduced);
    },
    [n, reduced],
  );

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" && active < n - 1) goTo(active + 1);
    else if (e.key === "ArrowLeft" && active > 0) goTo(active - 1);
    else return;
    e.preventDefault();
  };

  if (n === 0) return null;
  const current = devs[active];
  const palette = getLogoPalette(current.house ?? house);

  return (
    <section
      ref={sectionRef}
      id="pillar"
      aria-roledescription="carousel"
      aria-label="Developers"
      className="relative"
      style={{ height: `${n * 100}svh` }}
    >
      <div
        className="sticky top-0 h-[100svh] overflow-hidden"
        onKeyDown={onKeyDown}
        style={
          {
            ...houseVars(current, house),
            "--col": "clamp(54px, 7vw, 92px)",
            "--floor": "calc(52% + min(36svh, 300px))",
          } as CSSProperties
        }
      >
        {/* House-coloured halo behind the front card */}
        {devs.map((dev, i) => (
          <div
            key={dev.slug}
            aria-hidden
            className="pointer-events-none absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none"
            style={{
              ...houseVars(dev, house),
              opacity: i === active ? 1 : 0,
              background:
                "radial-gradient(ellipse 42% 40% at 50% 52%, color-mix(in srgb, var(--dev-mid) 20%, transparent), transparent 72%)",
            }}
          />
        ))}

        {/* The front developer's name as a huge ghost title behind the pillar */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-[14%] flex justify-center overflow-hidden select-none"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={current.slug}
              className="font-legendary text-[clamp(3.5rem,10vw,9.5rem)] leading-none tracking-[0.04em] whitespace-nowrap will-change-transform"
              style={{
                color: "transparent",
                WebkitTextStroke:
                  "1px color-mix(in srgb, var(--dev-mid) 55%, transparent)",
              }}
              initial={
                reduced ? { opacity: 0 } : { opacity: 0, y: 40, scale: 1.12 }
              }
              animate={{ opacity: 0.45, y: 0, scale: 1 }}
              exit={
                reduced ? { opacity: 0 } : { opacity: 0, y: -30, scale: 0.94 }
              }
              transition={{
                duration: reduced ? 0.2 : 0.8,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {current.name}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Spell burst when a card lands at the front */}
        {!reduced && (
          <>
            <motion.div
              key={`ring-${active}`}
              aria-hidden
              className="pointer-events-none absolute left-1/2 rounded-[50%] border-2"
              style={{
                width: "min(70vw, 620px)",
                height: "calc(min(70vw, 620px) * 0.16)",
                top: "var(--floor)",
                x: "-50%",
                y: "-50%",
                borderColor: "var(--dev-top)",
                boxShadow:
                  "0 0 40px var(--dev-mid), inset 0 0 30px var(--dev-mid)",
              }}
              initial={{ scale: 0.2, opacity: 0.9 }}
              animate={{ scale: 1.7, opacity: 0 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
            />
            <motion.div
              key={`flash-${active}`}
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 30% 45% at 50% 52%, color-mix(in srgb, var(--dev-top) 30%, transparent), transparent 70%)",
              }}
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
            />
          </>
        )}

        {/* Orbit rings on the floor */}
        {[1, 0.7].map((s) => (
          <div
            key={s}
            aria-hidden
            className={`pointer-events-none absolute left-1/2 rounded-[50%] border ${s < 1 ? "border-dashed" : ""}`}
            style={{
              width: `calc(min(92vw, 860px) * ${s})`,
              height: `calc(min(92vw, 860px) * ${s * 0.16})`,
              top: "var(--floor)",
              transform: "translate(-50%, -50%)",
              borderColor:
                "color-mix(in srgb, var(--dev-mid) 30%, transparent)",
              boxShadow:
                "0 0 30px color-mix(in srgb, var(--dev-mid) 18%, transparent)",
            }}
          />
        ))}

        {/* Cards */}
        <div className="absolute inset-0" style={{ perspective: "1400px" }}>
          {!reduced && (
            <PillarSparks
              colors={{ top: palette.top, mid: palette.mid }}
              speed={speed}
            />
          )}
          {/* The pillar: an aura of light around a runed stone column */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 z-50 h-full w-[calc(var(--col)*2.4)] -translate-x-1/2 animate-pulse opacity-35 blur-2xl motion-reduce:animate-none"
            style={{
              background:
                "linear-gradient(transparent, var(--dev-mid) 35%, var(--dev-top) 52%, var(--dev-bot) 70%, transparent)",
            }}
          />
          <RuneColumn columnRef={columnRef} />
          {devs.map((dev, i) => {
            const isActive = i === active;
            return (
              <div
                key={dev.slug}
                ref={(el) => {
                  slots.current[i] = el;
                }}
                className={`absolute w-[min(80vw,320px)] will-change-transform ${isActive ? "" : "cursor-pointer"}`}
                style={{
                  left: "calc(50% - min(80vw, 320px) / 2)",
                  top: "52%",
                }}
                onClick={isActive ? undefined : () => goTo(i)}
              >
                {/* Glow behind the front card, faded in by the pillar loop */}
                <div
                  data-glow
                  aria-hidden
                  className="pointer-events-none absolute -inset-4 rounded-3xl blur-2xl will-change-[opacity]"
                  style={{
                    ...houseVars(dev, house),
                    opacity: 0,
                    background:
                      "linear-gradient(160deg, var(--dev-top), var(--dev-mid), var(--dev-bot))",
                  }}
                />
                <div inert={!isActive} aria-hidden={!isActive || undefined}>
                  <DeveloperCard dev={dev} index={i} />
                </div>
                <div
                  data-shade
                  aria-hidden
                  className="pointer-events-none absolute inset-0 rounded-2xl bg-[#05060b] opacity-0 will-change-[opacity]"
                />
              </div>
            );
          })}
        </div>

        {/* Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-[120] flex flex-col items-center gap-1 px-6 text-center sm:bottom-8">
          <p className="font-mono text-[11px] tracking-[0.18em] text-slate-400 uppercase">
            <span style={{ color: "var(--dev-top)" }}>{pad(active + 1)}</span>
            {" / "}
            {pad(n)}
          </p>
          <p className="hidden font-mono text-[10.5px] text-slate-500 sm:block">
            scroll to turn the pillar · ← → to step · click a card for its
            README
          </p>
          <p className="font-mono text-[10.5px] text-slate-500 sm:hidden">
            scroll to turn · tap a card for its README
          </p>
          <p className="sr-only" aria-live="polite">
            {`${current.name}, ${current.contribution[0] ?? "Developer"}. Developer ${active + 1} of ${n}.`}
          </p>
        </div>

        {/* Progress dots */}
        <nav
          aria-label="Jump to a developer"
          className="absolute right-3 top-1/2 z-[120] -translate-y-1/2 sm:right-8"
        >
          <ol className="flex flex-col items-end gap-2">
            {devs.map((dev, i) => {
              const on = i === active;
              return (
                <li key={dev.slug} style={houseVars(dev, house)}>
                  <button
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={`Show ${dev.name}`}
                    aria-current={on ? "true" : undefined}
                    className={`group flex items-center gap-2.5 rounded-full p-1.5 ${FOCUS}`}
                  >
                    <span
                      className={`hidden font-mono text-[10.5px] whitespace-nowrap transition-opacity duration-300 sm:block ${
                        on
                          ? "opacity-90"
                          : "opacity-0 group-hover:opacity-70 group-focus-visible:opacity-70"
                      }`}
                      style={{ color: on ? "var(--dev-top)" : undefined }}
                    >
                      {dev.name}
                    </span>
                    <span
                      className="block w-2 rounded-full transition-all duration-500 motion-reduce:transition-none"
                      style={{
                        height: on ? 28 : 8,
                        background: on
                          ? "var(--dev-mid)"
                          : "rgba(255,255,255,0.25)",
                        boxShadow: on ? "0 0 12px var(--dev-mid)" : "none",
                      }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </section>
  );
}

/* ───────────── the column ───────────── */

const FACES = 16;
const RUNES = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ";
const ROWS = 9;
// Fades the column into the sky above the stage.
const FADE_TOP = "linear-gradient(to bottom, transparent, #000 30%)";

/**
 * A 16-sided stone column carved with glowing runes. It is a real 3D cylinder,
 * rotated by the pillar loop through `columnRef`, so its turn always matches
 * the cards. A flat shading layer on top fakes the light falling on it.
 */
function RuneColumn({
  columnRef,
}: {
  columnRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0"
        style={{
          zIndex: 50,
          height: "var(--floor)",
          width: 0,
          perspective: "1400px",
        }}
      >
        <div
          ref={columnRef}
          className="absolute inset-y-0 left-0 will-change-transform"
          style={{ transformStyle: "preserve-3d" }}
        >
          {Array.from({ length: FACES }, (_, f) => (
            <div
              key={f}
              className="absolute inset-y-0 flex flex-col items-center justify-evenly overflow-hidden"
              style={{
                width: `calc(var(--col) * ${Math.PI / FACES} + 1px)`,
                left: `calc(var(--col) * ${-Math.PI / FACES / 2})`,
                transform: `rotateY(${(f * 360) / FACES}deg) translateZ(calc(var(--col) / 2))`,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                background:
                  f % 2
                    ? "linear-gradient(#0f1320, #090b13)"
                    : "linear-gradient(#121726, #0b0e17)",
                boxShadow:
                  "inset 1px 0 0 color-mix(in srgb, var(--dev-mid) 16%, transparent)",
                mask: FADE_TOP,
                WebkitMask: FADE_TOP,
              }}
            >
              {Array.from({ length: ROWS }, (_, r) => (
                <span
                  key={r}
                  className="leading-none"
                  style={{
                    fontSize: "calc(var(--col) * 0.17)",
                    color: "var(--dev-top)",
                    opacity: (f + r) % 3 === 0 ? 0.95 : 0.35,
                    textShadow: "0 0 8px var(--dev-mid)",
                  }}
                >
                  {RUNES[(f * 7 + r * 5) % RUNES.length]}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Light from the front-left: dark edges and a soft highlight, so it reads as round */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2"
        style={{
          zIndex: 50,
          width: "var(--col)",
          height: "var(--floor)",
          background:
            "linear-gradient(90deg, rgba(3,4,8,0.85), rgba(3,4,8,0.15) 30%, rgba(255,255,255,0.07) 42%, rgba(3,4,8,0.1) 58%, rgba(3,4,8,0.9))",
          mask: FADE_TOP,
          WebkitMask: FADE_TOP,
        }}
      />

      {/* Glowing base where the column meets the floor */}
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 rounded-[50%]"
        style={{
          zIndex: 50,
          top: "var(--floor)",
          width: "calc(var(--col) * 2.2)",
          height: "calc(var(--col) * 0.5)",
          transform: "translate(-50%, -50%)",
          background:
            "radial-gradient(closest-side, color-mix(in srgb, var(--dev-top) 55%, #0b0e17), #0b0e17 70%, transparent)",
          boxShadow:
            "0 0 40px color-mix(in srgb, var(--dev-mid) 45%, transparent)",
        }}
      />
    </>
  );
}
