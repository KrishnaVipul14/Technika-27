"use client";

/**
 * Hero – a moonlit castle you look at, then fly up and over as you scroll.
 *
 *  • Scenery is layered SVG/CSS (moon, ridge, castle, pines, drifting mist) – no 3D, no canvas.
 *  • Pointer parallax moves every layer by its own depth; on phones the idle motion (mist, candles,
 *    embers, windows) carries the scene.
 *  • Scrolling through the pinned track separates the layers: copy lifts and dissolves, the crest
 *    rises away, the moon climbs, the castle sinks and the near pines rush past.
 *  • Colours come from the house theme, so changing house recolours the whole scene.
 *
 *  Copy block (title + buttons)
 *  • "Lumos" title: letters light up one by one, a soft candle halo breathes behind them and a single
 *    glint runs through the letters every few seconds.
 *  • "Spell" buttons: a wand-light follows the cursor, the wand flicks and sparks rise on hover/press.
 *  • Everything is transform / opacity driven (compositor only), no backdrop-filter, no JS animation
 *    loops, and all idle animation pauses once the copy has scrolled out of view.
 */

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "motion/react";
import { BookOpen } from "lucide-react";
import { gsap } from "@/lib/gsap";
import { SnitchArtwork } from "./ornaments";
import { useMagic } from "./experience";
import { festival } from "@/lib/festival";
import { HouseBanners } from "./house-banners";
import ParticleLogo from "./ParticleLogo";
import { useHouse } from "@/components/house-provider";
import { useTechnikaShell } from "@/components/dynamic-loading/shell";
import { spellBurst } from "./spell-burst";
import { RuneRing } from "./CastleScene";
import { Depth, useScene } from "./home-motion";

/* ───────────────────────── festival details (edit here) ───────────────────────── */

const FEST = {
  title: "TECHNIKA",
  tagline: "The annual techno-cultural festival",
};

/* ───────────────────────── motion variants ───────────────────────── */

const HERO_EASE = [0.16, 1, 0.3, 1] as const;

const heroContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.45 },
  },
};

// opacity + translate only – cheap on every device
const heroItemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 1.2, ease: HERO_EASE },
  },
};

const heroCrestVariants: Variants = {
  hidden: { opacity: 0, scale: 0.9, y: 18 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 1.6, delay: 0.1, ease: HERO_EASE },
  },
};

/* ───────────────────────── copy-block styles (scoped to .hx-copy) ───────────────────────── */

const HERO_CSS = `
.hx-copy{--hx-ease:cubic-bezier(.16,1,.3,1)}

/* idle loops stop as soon as the copy has faded out on scroll */
.hx-copy[data-paused="true"] *,
.hx-copy[data-paused="true"] *::before,
.hx-copy[data-paused="true"] *::after{animation-play-state:paused!important}

@keyframes hx-breathe{0%,100%{opacity:.7}50%{opacity:1}}
@keyframes hx-halo{0%,100%{opacity:.22}50%{opacity:.46}}
@keyframes hx-glint{0%{background-position:100% 0}12%,100%{background-position:0 0}}
@keyframes hx-sweep{from{transform:translateX(-140%) skewX(-18deg)}to{transform:translateX(330%) skewX(-18deg)}}
@keyframes hx-rise{
  0%{opacity:0;transform:translateY(6px) scale(.3) rotate(0)}
  30%{opacity:1}
  100%{opacity:0;transform:translateY(-18px) scale(1) rotate(90deg)}
}
@keyframes hx-flick{0%,100%{transform:rotate(0)}35%{transform:rotate(-16deg)}68%{transform:rotate(12deg)}}
@keyframes hx-pop{0%,100%{transform:scale(1)}45%{transform:scale(1.55)}}

/* ── title: candle halo + glint ── */
.hx-lumos{
  background:
    radial-gradient(40% 45% at 50% 50%,color-mix(in oklab,var(--fg-brand) 22%,transparent),transparent),
    radial-gradient(56% 62% at 50% 50%,rgba(0,0,0,.38),transparent);
  animation:hx-breathe 6s ease-in-out infinite;
}
.hx-ltr{
  text-shadow:
    0 0 26px color-mix(in oklab,var(--fg-brand) 34%,transparent),
    0 3px 14px rgba(0,0,0,.9);
}
.hx-glint{
  color:transparent;-webkit-text-fill-color:transparent;
  background-image:linear-gradient(105deg,transparent 38%,rgba(255,255,255,.95) 50%,transparent 62%);
  background-size:300% 100%;background-repeat:no-repeat;background-position:100% 0;
  -webkit-background-clip:text;background-clip:text;
}
.hx-on .hx-glint{animation:hx-glint 7s ease-in-out infinite;animation-delay:calc(2.3s + var(--i) * .085s)}

/* ── buttons ── */
.hx-cta{
  --mx:50%;--my:50%;
  position:relative;isolation:isolate;overflow:hidden;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:transform .5s var(--hx-ease),background-color .3s,border-color .3s,color .3s;
}
.hx-cta::before,.hx-cta::after{content:"";position:absolute;pointer-events:none;z-index:-1}
.hx-cta::before{inset:0;opacity:0;transition:opacity .35s}              /* wand-light spotlight */
.hx-cta::after{top:0;bottom:0;left:0;width:45%;transform:translateX(-140%) skewX(-18deg);
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent)}   /* enchanted sheen */
.hx-cta:focus-visible{outline:2px solid color-mix(in oklab,var(--fg-brand) 80%,#fff);outline-offset:3px}

.hx-cta--gold{
  background-image:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,0) 50%,rgba(0,0,0,.18));
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.24),inset 0 1px 0 rgba(255,255,255,.5),0 10px 24px -12px rgba(0,0,0,.8);
}
.hx-cta--gold::before{background:radial-gradient(7rem circle at var(--mx) var(--my),rgba(255,255,255,.42),transparent 70%)}

.hx-cta--ghost{
  border:1px solid rgba(255,255,255,.16);
  background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02)),rgba(8,8,12,.4);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.1);
}
.hx-cta--ghost::before{background:radial-gradient(7rem circle at var(--mx) var(--my),color-mix(in oklab,var(--fg-brand) 30%,transparent),transparent 70%)}

/* breathing halo behind the primary button (opacity + transform only) */
.hx-halo{
  position:absolute;inset:6px 8px -4px;border-radius:9999px;pointer-events:none;
  background:color-mix(in oklab,var(--fg-brand) 80%,transparent);filter:blur(16px);opacity:.3;
  animation:hx-halo 4.2s ease-in-out infinite;transition:transform .6s var(--hx-ease);
}

/* sparks */
.hx-sparks{position:absolute;inset:0;z-index:-1;pointer-events:none}
.hx-sparks i{
  position:absolute;width:7px;height:7px;background:#fff;opacity:0;
  clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);
}
.hx-sparks i:nth-child(1){left:12%;top:58%}
.hx-sparks i:nth-child(2){left:48%;top:66%;width:5px;height:5px;--d:.45s}
.hx-sparks i:nth-child(3){left:82%;top:55%;--d:.9s}

/* icons */
.hx-wand{transform-origin:20% 85%}
.hx-tip{transform-box:fill-box;transform-origin:center}
.hx-book{transition:transform .5s var(--hx-ease)}

/* hover (real pointers only, so touch screens never get a stuck hover) */
@media (hover:hover){
  .hx-cta:hover{transform:translateY(-2px)}
  .hx-cta:hover::before{opacity:1}
  .hx-cta--gold:hover::after{animation:hx-sweep .95s var(--hx-ease) 1}
  .hx-cta--ghost:hover{border-color:color-mix(in oklab,var(--fg-brand) 55%,transparent);color:#fff}
  .hx-cta:hover .hx-wand{animation:hx-flick .7s var(--hx-ease)}
  .hx-cta:hover .hx-tip{animation:hx-pop .7s ease-out}
  .hx-cta:hover .hx-sparks i{animation:hx-rise 1.5s ease-out var(--d,0s) infinite}
  .hx-cta:hover .hx-book{transform:translateY(-1px) rotate(-8deg) scale(1.1)}
  .hx-wrap:hover .hx-halo{transform:scale(1.1,1.3)}
}

/* keyboard focus + touch press get the same cast */
.hx-cta:focus-visible::before,.hx-cta:active::before{opacity:1}
.hx-cta:is(:focus-visible,:active) .hx-wand{animation:hx-flick .7s var(--hx-ease)}
.hx-cta:is(:focus-visible,:active) .hx-tip{animation:hx-pop .7s ease-out}
.hx-cta:is(:focus-visible,:active) .hx-sparks i{animation:hx-rise 1.5s ease-out var(--d,0s) infinite}
.hx-cta:active{transform:scale(.96);transition-duration:.12s}

@media (prefers-reduced-motion:reduce){
  .hx-lumos,.hx-halo,.hx-glint,.hx-cta *,.hx-cta::after{animation:none!important}
  .hx-cta,.hx-cta *{transition-duration:.01ms!important}
}
`;

/* ───────────────────────── small helpers ───────────────────────── */

// wand-light follows the mouse inside a button (CSS vars only – no React state, no re-render)
function trackGlow(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
}

function WandIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="17"
      height="17"
      fill="none"
      aria-hidden="true"
      className="hx-wand shrink-0"
    >
      <path
        d="M4 20 14 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className="hx-tip"
        fill="currentColor"
        d="M17.5 2.5l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1z"
      />
      <path
        fill="currentColor"
        opacity=".7"
        d="M5.5 3.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"
      />
    </svg>
  );
}

const CTA_BASE =
  "hx-cta inline-flex h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.1em] sm:h-12 sm:gap-2.5 sm:px-8 sm:text-[13px] sm:tracking-[0.14em]";

/* ───────────────────────── golden snitch (unchanged) ───────────────────────── */

function GoldenSnitch() {
  const realmRef = useRef<HTMLDivElement>(null);
  const snitchRef = useRef<HTMLDivElement>(null);
  const { enabled } = useMagic();

  useEffect(() => {
    const realm = realmRef.current;
    const snitch = snitchRef.current;
    if (!realm || !snitch || !enabled) return;

    let flight: gsap.core.Timeline | undefined;
    const bank = { angle: 0 };

    const buildFlight = () => {
      const width = realm.clientWidth;
      const height = realm.clientHeight;
      flight?.kill();

      gsap.set(snitch, {
        x: width * 0.78,
        y: height * 0.22,
        opacity: 1,
        scale: 1,
        rotation: -12,
      });

      flight = gsap.timeline({ repeat: -1, defaults: { ease: "none" } });
      flight.to(snitch, {
        duration: 15,
        motionPath: {
          path: [
            { x: width * 0.78, y: height * 0.22 },
            { x: width * 0.88, y: height * 0.42 },
            { x: width * 0.65, y: height * 0.62 },
            { x: width * 0.22, y: height * 0.54 },
            { x: width * 0.12, y: height * 0.28 },
            { x: width * 0.4, y: height * 0.32 },
            { x: width * 0.66, y: height * 0.34 },
            { x: width * 0.82, y: height * 0.18 },
            { x: width * 0.78, y: height * 0.22 },
          ],
          curviness: 1.4,
        },
        onUpdate: () => {
          if (!flight) return;
          const phase = flight.progress();
          bank.angle = Math.sin(phase * Math.PI * 6) * 22;
          gsap.set(snitch, { rotation: bank.angle });
        },
      });
    };

    const resize = new ResizeObserver(buildFlight);
    resize.observe(realm);
    buildFlight();

    return () => {
      flight?.kill();
      resize.disconnect();
    };
  }, [enabled]);

  return (
    <div
      ref={realmRef}
      className="snitch-realm pointer-events-none absolute inset-0 z-[8]"
      aria-hidden="true"
    >
      <div
        className="flying-snitch absolute left-0 top-0 h-12 w-[4.5rem] will-change-transform sm:h-16 sm:w-24 [&_svg]:relative [&_svg]:block [&_svg]:size-full"
        ref={snitchRef}
      >
        <SnitchArtwork />
      </div>
    </div>
  );
}

/* ───────────────────────── title: Lumos – letters light up, halo breathes, glint passes ───────────────────────── */

function LumosTitle({ text, ready }: { text: string; ready: boolean }) {
  const letters = Array.from(text);

  return (
    <h1
      id="hero-title"
      aria-label={text}
      className="relative isolate mt-4 inline-block select-none font-harryp text-fg-brand text-[clamp(2rem,10.5vw,3rem)] font-normal uppercase leading-[1.08] tracking-[0.14em] transition-colors duration-500 max-lg:pl-[0.15em] sm:mt-5 sm:text-[clamp(3.85rem,11vw,5.25rem)] sm:tracking-[0.16em] lg:mt-6 lg:text-[clamp(3rem,5vw,6rem)]"
    >
      {/* candle halo + soft scrim for legibility, fades in after the letters */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-[14%] -inset-y-[45%] -z-10"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : undefined}
        transition={{ duration: 2.4, delay: 0.8, ease: "easeOut" }}
      >
        <span className="hx-lumos absolute inset-0" />
      </motion.span>

      {letters.map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="hx-ltr inline-block"
          initial={{ opacity: 0, y: 30, filter: "blur(12px)" }}
          animate={
            ready ? { opacity: 1, y: 0, filter: "blur(0px)" } : undefined
          }
          transition={{ duration: 1.5, delay: 0.1 + i * 0.07, ease: HERO_EASE }}
        >
          {ch}
        </motion.span>
      ))}

      {/* glint: a ripple of light runs through the letters, starts only once the title is lit */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 whitespace-nowrap max-lg:pl-[0.15em] ${
          ready ? "hx-on" : ""
        }`}
      >
        {letters.map((ch, i) => (
          <span
            key={i}
            className="hx-glint inline-block"
            style={{ "--i": i } as CSSProperties}
          >
            {ch}
          </span>
        ))}
      </span>
    </h1>
  );
}

/* ───────────────────────── hero ───────────────────────── */

export function Hero() {
  const track = useRef<HTMLDivElement>(null);
  const { house: activeHouse } = useHouse();
  const router = useRouter();
  const { ready: shellReady } = useTechnikaShell();
  const { reduce } = useScene();
  const k = reduce ? 0 : 1;
  const house = activeHouse === "default" ? "hufflepuff" : activeHouse;
  const registerHref = "/registrations";

  // The hero is pinned for an extra stretch of scrolling; that stretch drives the cloud flight into the castle.
  const { scrollYProgress } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  });
  const exit = useSpring(scrollYProgress, {
    stiffness: 125,
    damping: 28,
    mass: 0.45,
  });

  // copy lifts away and dissolves cleanly (transform + opacity only for zero-lag scroll)
  const copyY = useTransform(exit, [0, 0.3], [0, -120 * k]);
  const copyOpacity = useTransform(exit, [0.02, 0.28], [1, 0]);
  // pause the copy's idle animations (halo, glint, button glow) once it has faded out
  const [copyLive, setCopyLive] = useState(true);
  useMotionValueEvent(copyOpacity, "change", (v: number) => {
    const live = v > 0.01;
    setCopyLive((cur) => (cur === live ? cur : live));
  });
  // crest rises and shrinks away before the timeline overlaps
  const crestY = useTransform(exit, [0, 0.34], [0, -90 * k]);
  const crestScale = useTransform(exit, [0, 0.34], [1, 1 - 0.16 * k]);
  const crestOpacity = useTransform(exit, [0.04, 0.32], [1, 0]);
  // pause ParticleLogo RAF as soon as the crest fades out
  const [crestVisible, setCrestVisible] = useState(true);
  useMotionValueEvent(crestOpacity, "change", (v: number) => {
    const show = v > 0.01;
    setCrestVisible((cur) => (cur === show ? cur : show));
  });
  // Golden Snitch stays flying through the hero and darts away right in between the castle → night transition
  const snitchOpacity = useTransform(exit, [0.36, 0.7], [1, 0]);
  const snitchX = useTransform(exit, [0.36, 0.72], [0, 110 * k]);
  const snitchY = useTransform(exit, [0.36, 0.72], [0, -85 * k]);
  const snitchScale = useTransform(exit, [0.36, 0.72], [1, 1 - 0.32 * k]);

  return (
    <div
      ref={track}
      id="hero-track"
      className="relative h-[260svh] sm:h-[300svh]"
    >
      <section
        className="hero sticky top-0 isolate flex h-[100svh] min-h-[560px] select-none flex-col justify-between overflow-hidden text-zinc-100"
        aria-labelledby="hero-title"
      >
        <style dangerouslySetInnerHTML={{ __html: HERO_CSS }} />
        <HouseBanners />
        <motion.div
          style={{
            opacity: snitchOpacity,
            x: snitchX,
            y: snitchY,
            scale: snitchScale,
          }}
          className="pointer-events-none absolute inset-0 z-[8]"
          aria-hidden="true"
        >
          <GoldenSnitch />
        </motion.div>

        {/* ───── content ───── */}
        <div className="relative z-[6] flex flex-1 items-center px-5 pb-6 pt-20 sm:px-8 sm:pb-8 sm:pt-24 lg:px-14 lg:pb-12 lg:pt-24">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-center gap-5 sm:gap-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8 xl:gap-12">
            {/* Copy */}
            <motion.div
              style={{ y: copyY, opacity: copyOpacity }}
              data-paused={!copyLive}
              className="hx-copy order-2 w-full lg:order-1 lg:w-[54%]"
            >
              <Depth mx={4} my={3}>
                <motion.div
                  variants={heroContainerVariants}
                  initial="hidden"
                  animate={shellReady ? "visible" : "hidden"}
                  className="flex w-full flex-col items-center text-center lg:items-start lg:text-left"
                >
                  <motion.div
                    variants={heroItemVariants}
                    className="flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.2em] text-zinc-400 sm:text-xs sm:tracking-[0.32em] lg:justify-start"
                  >
                    <span className="h-px w-8 bg-gradient-to-r from-white/30 to-transparent max-lg:hidden sm:w-12" />
                    <span className="h-px w-6 bg-gradient-to-r from-transparent to-white/25 max-sm:hidden lg:hidden" />
                    BIRLA INSTITUTE OF TECHNOLOGY · PATNA
                    <span className="h-px w-6 bg-gradient-to-l from-transparent to-white/25 max-sm:hidden lg:hidden" />
                  </motion.div>

                  <div className="flex flex-col items-center lg:items-start">
                    <LumosTitle text={FEST.title} ready={shellReady} />

                    <motion.p
                      variants={heroItemVariants}
                      className="mt-2 font-serif text-base italic tracking-wide text-zinc-300 sm:mt-3 sm:text-xl lg:text-2xl"
                    >
                      {FEST.tagline}
                    </motion.p>
                  </div>

                  <div className="mt-5 flex flex-col items-center gap-5 sm:mt-7 sm:gap-7 lg:items-start">
                    {/* date – numerals in house colour, flanked by fading rules */}
                    <motion.div
                      variants={heroItemVariants}
                      className="flex items-center gap-3 sm:gap-4"
                    >
                      <span
                        aria-hidden="true"
                        className="h-px w-8 bg-gradient-to-l from-white/30 to-transparent sm:w-14 lg:hidden"
                      />
                      <span
                        aria-hidden="true"
                        className="hidden size-1.5 rotate-45 bg-fg-brand opacity-80 lg:block"
                      />
                      <p className="flex items-baseline gap-x-2.5 font-serif text-[13px] tracking-[0.16em] text-zinc-300 sm:gap-x-3.5 sm:text-lg lg:text-xl">
                        <span className="text-xl font-medium tracking-[0.08em] text-fg-brand sm:text-3xl lg:text-4xl">
                          {festival.start.slice(8, 10)}
                          <span className="mx-1.5 font-light text-zinc-500 sm:mx-2.5">
                            –
                          </span>
                          {festival.end.slice(8, 10)}
                        </span>
                        <span className="uppercase">{festival.dateLabel.split(" ").slice(1).join(" ")}</span>
                      </p>
                      <span
                        aria-hidden="true"
                        className="h-px w-8 bg-gradient-to-r from-white/30 to-transparent sm:w-14 lg:w-24"
                      />
                    </motion.div>

                    {/* spell buttons */}
                    <motion.div
                      variants={heroItemVariants}
                      className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-4 lg:justify-start"
                    >
                      <span className="hx-wrap relative inline-flex">
                        <span aria-hidden="true" className="hx-halo" />
                        <Link
                          href={registerHref}
                          onPointerMove={trackGlow}
                          onPointerEnter={trackGlow}
                          onClick={(e) => {
                            spellBurst(e);
                            // let modifier/middle clicks open a new tab as usual
                            if (
                              e.metaKey ||
                              e.ctrlKey ||
                              e.shiftKey ||
                              e.button !== 0
                            )
                              return;
                            e.preventDefault();
                            setTimeout(
                              () => router.push(registerHref),
                              380,
                            );
                          }}
                          className={`${CTA_BASE} hx-cta--gold bg-brand text-brand-on hover:bg-brand-hover active:bg-brand-active`}
                        >
                          <WandIcon />
                          <span>Registrations</span>
                          <span aria-hidden="true" className="hx-sparks">
                            <i />
                            <i />
                            <i />
                          </span>
                        </Link>
                      </span>

                      <Link
                        href="/events"
                        onPointerMove={trackGlow}
                        onPointerEnter={trackGlow}
                        onClick={spellBurst}
                        className={`${CTA_BASE} hx-cta--ghost text-zinc-100`}
                      >
                        <span>Explore Events</span>
                        <BookOpen size={15} className="hx-book shrink-0" />
                      </Link>
                    </motion.div>
                  </div>
                </motion.div>
              </Depth>
            </motion.div>

            {/* Crest: interactive particle logo inside slowly turning rune rings */}
            <motion.div
              variants={heroCrestVariants}
              initial="hidden"
              animate={shellReady ? "visible" : "hidden"}
              className="relative order-1 flex w-full flex-col items-center justify-center lg:order-2 lg:w-[46%]"
            >
              <motion.div
                style={{ y: crestY, scale: crestScale, opacity: crestOpacity }}
              >
                <Depth mx={14} my={9}>
                  <div
                    data-cursor="grab"
                    className="relative flex h-[155px] w-[155px] cursor-grab items-center justify-center sm:h-[200px] sm:w-[200px] md:h-[230px] md:w-[230px] lg:h-[460px] lg:w-[460px] xl:h-[530px] xl:w-[530px]"
                  >
                    <div className="hx-spin pointer-events-none absolute -inset-[6%] opacity-40">
                      <RuneRing className="h-full w-full" />
                    </div>
                    <div className="hx-spin-rev pointer-events-none absolute -inset-[16%] opacity-25">
                      <RuneRing className="h-full w-full" />
                    </div>
                    <ParticleLogo
                      src={`/images/${house}.png`}
                      dotSize={1.18}
                      background="transparent"
                      active={shellReady && crestVisible}
                      ariaLabel={`${house} interactive particle crest`}
                    />
                  </div>
                </Depth>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Hero;
