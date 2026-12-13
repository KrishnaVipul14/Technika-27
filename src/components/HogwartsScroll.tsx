"use client";

/**
 * HogwartsScroll – the story that follows the hero.
 *
 * The three.js world is gone. The scenery lives in <CastleBackdrop /> and the hero;
 * these chapters are ordinary flowing sections that rise in, reveal, and drift out as you scroll:
 *
 *   #timeline  candles that light up one by one as the spine fills
 *   #about     headline + stats that count up
 *   #campus    engraved list of pillars that wipe in
 *   #sponsors  choose-your-house crests (recolours the whole page) + final call to action
 */

import Link from "next/link";
import { festivalDays, festivalStats } from "@/lib/festival";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Building2,
  Cpu,
  GraduationCap,
  Landmark,
  Lock,
  Trophy,
  Users,
} from "lucide-react";
import { setHomeIntroCompleted } from "@/lib/intro-state";
import { useAuth } from "@/components/auth-provider";
import { useMagic } from "@/components/experience";
import { useHouse } from "@/components/house-provider";
import { houseThemes } from "@/lib/houses";
import { spellBurst } from "@/components/spell-burst";
import { RuneRing } from "./CastleScene";
import {
  EASE,
  Parallax,
  Rise,
  ScrollStage,
  WordsReveal,
  useScene,
} from "./home-motion";

/* ───────────────────────── content ───────────────────────── */

const EVENT_STATS = [
  { value: festivalStats.events, label: "Events", icon: Trophy },
  { value: festivalStats.participants, label: "Participants", icon: Users },
  { value: festivalStats.colleges, label: "Colleges", icon: GraduationCap },
] as const;

const BIT_PILLARS = [
  { label: "BIT Legacy", icon: Landmark },
  { label: "BIT Mesra Excellence", icon: Award },
  { label: "Modern Campus", icon: Building2 },
  { label: "Innovation & Growth", icon: Cpu },
] as const;

/** Must match the keys of your house provider and the files in /public/images/<house>.png */
const HOUSES = ["gryffindor", "hufflepuff", "ravenclaw", "slytherin"] as const;

/* ───────────────────────── shared editorial tokens ───────────────────────── */

const SHELL = "relative mx-auto max-w-7xl px-5 sm:px-10 lg:px-14";
const SECTION = "py-20 sm:py-28 lg:py-32";
const KICKER =
  "font-jakarta inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-fg-brand/90";
const H2_PRIMARY =
  "font-cinzel text-[clamp(1.75rem,3.4vw,2.95rem)] font-medium leading-[1.14] tracking-[0.02em] text-[#f7f2e7] [text-shadow:0_2px_18px_rgba(0,0,0,0.65)]";
const H2_ACCENT =
  "font-serif text-[clamp(2.15rem,4.3vw,3.75rem)] font-medium italic leading-[1.04] tracking-[-0.01em] text-fg-brand [text-shadow:0_2px_20px_rgba(0,0,0,0.6)]";
const BODY =
  "font-jakarta text-[15px] font-normal leading-[1.8] text-zinc-300/95 sm:text-[16.5px]";
const LINK =
  "font-jakarta inline-flex items-center gap-2 rounded-full border border-brand/35 bg-brand/[0.08] px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-fg-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] transition-all duration-300 hover:-translate-y-0.5 hover:border-brand/70 hover:bg-brand/[0.16] hover:text-white";
const GLASS =
  "relative overflow-hidden rounded-3xl border border-white/[0.14] bg-transparent backdrop-blur-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]";
const FLAME =
  "radial-gradient(ellipse at 50% 75%, #fff8e1 0%, #ffd98a 40%, #ff9d3c 72%, transparent 100%)";

/* ───────────────────────── hero spell CTA styles & helpers ───────────────────────── */

const CTA_BASE =
  "hs-cta font-jakarta inline-flex h-11 select-none items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-[11px] font-semibold uppercase tracking-[0.1em] sm:h-12 sm:gap-2.5 sm:px-8 sm:text-[13px] sm:tracking-[0.14em]";

const SPELL_CTA_CSS = `
.hs-scroll{--hs-ease:cubic-bezier(.16,1,.3,1)}
@keyframes hs-halo{0%,100%{opacity:.22}50%{opacity:.46}}
@keyframes hs-sweep{from{transform:translateX(-140%) skewX(-18deg)}to{transform:translateX(330%) skewX(-18deg)}}
@keyframes hs-rise{
  0%{opacity:0;transform:translateY(6px) scale(.3) rotate(0)}
  30%{opacity:1}
  100%{opacity:0;transform:translateY(-18px) scale(1) rotate(90deg)}
}
@keyframes hs-flick{0%,100%{transform:rotate(0)}35%{transform:rotate(-16deg)}68%{transform:rotate(12deg)}}
@keyframes hs-pop{0%,100%{transform:scale(1)}45%{transform:scale(1.55)}}

.hs-cta{
  --mx:50%;--my:50%;
  position:relative;isolation:isolate;overflow:hidden;
  -webkit-tap-highlight-color:transparent;touch-action:manipulation;
  transition:transform .5s var(--hs-ease),background-color .3s,border-color .3s,color .3s;
}
.hs-cta::before,.hs-cta::after{content:"";position:absolute;pointer-events:none;z-index:-1}
.hs-cta::before{inset:0;opacity:0;transition:opacity .35s}
.hs-cta::after{top:0;bottom:0;left:0;width:45%;transform:translateX(-140%) skewX(-18deg);
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.4),transparent)}
.hs-cta:focus-visible{outline:2px solid color-mix(in oklab,var(--fg-brand) 80%,#fff);outline-offset:3px}

.hs-cta--gold{
  background-image:linear-gradient(180deg,rgba(255,255,255,.26),rgba(255,255,255,0) 50%,rgba(0,0,0,.18));
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.24),inset 0 1px 0 rgba(255,255,255,.5),0 10px 24px -12px rgba(0,0,0,.8);
}
.hs-cta--gold::before{background:radial-gradient(7rem circle at var(--mx) var(--my),rgba(255,255,255,.42),transparent 70%)}

.hs-cta--ghost{
  border:1px solid rgba(255,255,255,.16);
  background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02)),rgba(8,8,12,.4);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.1);
}
.hs-cta--ghost::before{background:radial-gradient(7rem circle at var(--mx) var(--my),color-mix(in oklab,var(--fg-brand) 30%,transparent),transparent 70%)}

.hs-halo{
  position:absolute;inset:6px 8px -4px;border-radius:9999px;pointer-events:none;
  background:color-mix(in oklab,var(--fg-brand) 80%,transparent);filter:blur(16px);opacity:.3;
  animation:hs-halo 4.2s ease-in-out infinite;transition:transform .6s var(--hs-ease);
}

.hs-sparks{position:absolute;inset:0;z-index:-1;pointer-events:none}
.hs-sparks i{
  position:absolute;width:7px;height:7px;background:#fff;opacity:0;
  clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);
}
.hs-sparks i:nth-child(1){left:12%;top:58%}
.hs-sparks i:nth-child(2){left:48%;top:66%;width:5px;height:5px;--d:.45s}
.hs-sparks i:nth-child(3){left:82%;top:55%;--d:.9s}

.hs-wand{transform-origin:20% 85%}
.hs-tip{transform-box:fill-box;transform-origin:center}
.hs-book{transition:transform .5s var(--hs-ease)}

@media (hover:hover){
  .hs-cta:hover{transform:translateY(-2px)}
  .hs-cta:hover::before{opacity:1}
  .hs-cta--gold:hover::after{animation:hs-sweep .95s var(--hs-ease) 1}
  .hs-cta--ghost:hover{border-color:color-mix(in oklab,var(--fg-brand) 55%,transparent);color:#fff}
  .hs-cta:hover .hs-wand{animation:hs-flick .7s var(--hs-ease)}
  .hs-cta:hover .hs-tip{animation:hs-pop .7s ease-out}
  .hs-cta:hover .hs-sparks i{animation:hs-rise 1.5s ease-out var(--d,0s) infinite}
  .hs-cta:hover .hs-book{transform:translateY(-1px) rotate(-8deg) scale(1.1)}
  .hs-wrap:hover .hs-halo{transform:scale(1.1,1.3)}
}

.hs-cta:focus-visible::before,.hs-cta:active::before{opacity:1}
.hs-cta:is(:focus-visible,:active) .hs-wand{animation:hs-flick .7s var(--hs-ease)}
.hs-cta:is(:focus-visible,:active) .hs-tip{animation:hs-pop .7s ease-out}
.hs-cta:is(:focus-visible,:active) .hs-sparks i{animation:hs-rise 1.5s ease-out var(--d,0s) infinite}
.hs-cta:active{transform:scale(.96);transition-duration:.12s}

@media (prefers-reduced-motion:reduce){
  .hs-halo,.hs-cta *,.hs-cta::after{animation:none!important}
  .hs-cta,.hs-cta *{transition-duration:.01ms!important}
}
`;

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
      className="hs-wand shrink-0"
    >
      <path
        d="M4 20 14 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        className="hs-tip"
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

/* ───────────────────────── small pieces ───────────────────────── */

function Kicker({
  label,
  centered = false,
}: {
  label: string;
  centered?: boolean;
}) {
  return (
    <div
      className={`mb-4 flex items-center gap-3 ${centered ? "justify-center" : ""}`}
    >
      <span
        aria-hidden="true"
        className="h-px w-6 bg-gradient-to-r from-brand/80 to-transparent"
      />
      <span className={KICKER}>{label}</span>
      {centered && (
        <span
          aria-hidden="true"
          className="h-px w-6 bg-gradient-to-l from-brand/80 to-transparent"
        />
      )}
    </div>
  );
}

/** House-coloured hairline along the top edge of a showcase panel. */
function Hairline() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-8 top-0 h-px"
      style={{
        background:
          "linear-gradient(90deg, transparent, color-mix(in oklab, var(--brand, #c9a24a) 75%, transparent), transparent)",
      }}
    />
  );
}

/** A big, faint rune circle that turns slowly as it scrolls past. */
function RingBackdrop({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { reduce } = useScene();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const rotate = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 140]);
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute ${className}`}
    >
      <motion.div style={{ rotate }} className="h-full w-full opacity-[0.16]">
        <RuneRing className="h-full w-full" />
      </motion.div>
    </div>
  );
}

/* ───────────────────────── 1 · timeline ───────────────────────── */

/** A candle on the spine – `flame` (0‒1) is driven by scroll, so it lights as the line reaches it. */
function DayCandle({ flame }: { flame: MotionValue<number> }) {
  return (
    <div
      aria-hidden="true"
      className="absolute left-0 top-5 flex h-10 w-10 items-end justify-center"
    >
      <span
        className="relative block h-5 w-[7px] rounded-[2px]"
        style={{
          background: "linear-gradient(90deg,#7d7767,#e6dec8 50%,#a69f88)",
        }}
      >
        <motion.span
          className="pointer-events-none absolute bottom-full left-[-18px] mb-[-15px] block h-[44px] w-[44px] rounded-full"
          style={{
            opacity: flame,
            background:
              "radial-gradient(circle, color-mix(in oklab, var(--brand, #c9a24a) 55%, transparent) 0%, transparent 65%)",
          }}
        />
        <motion.span
          className="absolute bottom-full left-[-1px] mb-px block h-[14px] w-[9px]"
          style={{ scale: flame, opacity: flame, transformOrigin: "50% 100%" }}
        >
          <span
            className="hx-flame block h-full w-full"
            style={{
              borderRadius: "50% 50% 50% 50% / 65% 65% 35% 35%",
              background: FLAME,
              boxShadow: "0 0 10px 2px rgba(255,176,70,.55)",
            }}
          />
        </motion.span>
      </span>
    </div>
  );
}

function DayEntry({
  item,
  idx,
  fill,
}: {
  item: (typeof festivalDays)[number];
  idx: number;
  fill: MotionValue<number>;
}) {
  const t = (idx + 0.5) / festivalDays.length; // where along the spine this day sits
  const flame = useTransform(fill, [t - 0.07, t - 0.01], [0, 1]);
  const reveal = useTransform(fill, [t - 0.16, t - 0.03], [0, 1]);
  const opacity = useTransform(reveal, [0, 1], [0.42, 1]);
  const x = useTransform(reveal, [0, 1], [24, 0]);
  return (
    <li className="relative pl-14 sm:pl-16">
      <DayCandle flame={flame} />
      <motion.div
        style={{ opacity, x }}
        className="group relative overflow-hidden rounded-2xl border border-white/[0.14] bg-transparent px-6 py-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-[3px] transition-colors duration-300 hover:border-brand/45"
      >
        <div className="flex items-center justify-between gap-4">
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.24em] text-fg-brand tabular-nums [text-shadow:0_1px_10px_rgba(0,0,0,0.75)]">
            0{idx + 1} · {item.date}
          </p>
          <span
            aria-hidden="true"
            className="h-px w-8 bg-gradient-to-r from-brand/45 to-transparent transition-all duration-300 group-hover:w-12 group-hover:from-brand/80"
          />
        </div>
        <h3 className="mt-2 font-cinzel text-[1.25rem] font-medium tracking-[0.015em] text-[#f6f1e4] [text-shadow:0_2px_14px_rgba(0,0,0,0.85)] sm:text-[1.45rem]">
          {item.title}
        </h3>
        <p className="mt-1.5 max-w-md font-jakarta text-[14.5px] leading-[1.68] text-zinc-200/95 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)] sm:text-[15px]">
          {item.preview} Session dates to be announced.
        </p>
      </motion.div>
    </li>
  );
}

function TimelineChapter() {
  const spineRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: spineRef,
    offset: ["start 70%", "end 55%"],
  });
  const fill = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 28,
    mass: 0.5,
  });

  return (
    <ScrollStage
      id="timeline"
      className="pt-8 pb-20 sm:pt-12 sm:pb-28 lg:pt-14 lg:pb-32"
    >
      <div className={`${SHELL} grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-20`}>
        <RingBackdrop className="-left-40 top-0 hidden h-[560px] w-[560px] lg:block" />

        <div className="relative lg:sticky lg:top-32 lg:self-start">
          <Kicker label="I · The Chronicle" />
          <h2>
            <WordsReveal text="Three days of Technika," className={H2_PRIMARY} />
            <WordsReveal
              text="from arrival to finale."
              className={H2_ACCENT}
              delay={0.25}
            />
          </h2>
          <Rise delay={0.35} className="mt-6 max-w-md">
            <p className={BODY}>
              The festival runs from 15–17 January 2027. Session dates and times are to be announced.
            </p>
          </Rise>
          <Rise delay={0.45} className="mt-8">
            <Link href="/timeline" className={LINK}>
              Programme <ArrowUpRight size={13} />
            </Link>
          </Rise>
        </div>

        <div ref={spineRef} className="relative">
          <div
            aria-hidden="true"
            className="absolute bottom-4 left-[19px] top-6 w-[2px] overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              style={{ scaleY: fill }}
              className="h-full w-full origin-top rounded-full bg-brand shadow-[0_0_12px_var(--brand)]"
            />
          </div>
          <ol className="relative space-y-7 sm:space-y-10">
            {festivalDays.map((d, i) => (
              <DayEntry key={d.date} item={d} idx={i} fill={fill} />
            ))}
          </ol>
        </div>
      </div>
    </ScrollStage>
  );
}

/* ───────────────────────── 2 · about the festival ───────────────────────── */

function StatRow({
  value,
  label,
  Icon,
  i,
}: {
  value: string;
  label: string;
  Icon: (typeof EVENT_STATS)[number]["icon"];
  i: number;
}) {
  return (
    <div className="relative flex items-center gap-5 py-6 first:pt-2 last:pb-2 sm:py-7">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand/30 bg-transparent text-fg-brand shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
        <Icon size={19} aria-hidden="true" />
      </span>
      <span className="font-cinzel text-4xl font-semibold leading-none tracking-[0.02em] text-fg-brand tabular-nums [text-shadow:0_2px_16px_rgba(0,0,0,0.75)] sm:text-[3.1rem]">
        {value}
      </span>
      <span className="font-jakarta ml-auto text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-200 [text-shadow:0_1px_10px_rgba(0,0,0,0.85)]">
        {label}
      </span>
      {i < EVENT_STATS.length - 1 && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-brand/55 via-brand/20 to-transparent"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 1.4, delay: 0.1 + i * 0.15, ease: EASE }}
        />
      )}
    </div>
  );
}

function AboutChapter() {
  return (
    <ScrollStage id="about" className={SECTION}>
      <div
        className={`${SHELL} grid items-center gap-12 lg:grid-cols-[6fr_5fr] lg:gap-20`}
      >
        <RingBackdrop className="-right-52 -top-24 hidden h-[620px] w-[620px] lg:block" />

        <Parallax distance={26}>
          <Kicker label="II · The Convocation" />
          <h2>
            <WordsReveal text="Annual tech fest" className={H2_PRIMARY} />
            <WordsReveal
              text="of BIT Patna."
              className={H2_ACCENT}
              delay={0.2}
            />
          </h2>
          <Rise delay={0.3} className="mt-6 max-w-xl">
            <p className={BODY}>
              BIT Patna&apos;s flagship festival celebrating innovation and
              hands-on engineering through hackathons, robotics, workshops, and
              industry talks.
            </p>
          </Rise>
          <Rise delay={0.4} className="mt-8">
            <Link
              href="/events"
              onPointerMove={trackGlow}
              onPointerEnter={trackGlow}
              onClick={spellBurst}
              className={`${CTA_BASE} hs-cta--ghost text-zinc-100`}
            >
              <span>Explore Events</span>
              <BookOpen size={15} className="hs-book shrink-0" />
            </Link>
          </Rise>
        </Parallax>

        <Parallax distance={-34}>
          <div className={`${GLASS} p-7 sm:p-10`}>
            <Hairline />
            {EVENT_STATS.map(({ value, label, icon }, i) => (
              <StatRow
                key={label}
                value={value}
                label={label}
                Icon={icon}
                i={i}
              />
            ))}
          </div>
        </Parallax>
      </div>
    </ScrollStage>
  );
}

/* ───────────────────────── 3 · campus ───────────────────────── */

function Pillar({
  label,
  Icon,
  i,
}: {
  label: string;
  Icon: (typeof BIT_PILLARS)[number]["icon"];
  i: number;
}) {
  return (
    <motion.li
      initial={{ clipPath: "inset(0 100% 0 0)" }}
      whileInView={{ clipPath: "inset(0 0% 0 0)" }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 1.2, delay: i * 0.12, ease: EASE }}
      className="group relative flex items-center justify-between gap-5 py-6 sm:py-7"
    >
      <div className="flex items-center gap-4">
        <span className="font-jakarta text-[11px] font-semibold tracking-[0.22em] text-fg-brand/70 tabular-nums">
          0{i + 1}
        </span>
        <span className="font-cinzel text-[1.2rem] font-medium tracking-[0.015em] text-[#f5f0e6] transition-colors duration-500 group-hover:text-fg-brand sm:text-[1.45rem]">
          {label}
        </span>
      </div>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-transparent text-fg-brand/90 transition-all duration-500 group-hover:scale-105 group-hover:border-brand/50">
        <Icon size={18} aria-hidden="true" />
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-brand shadow-[0_0_10px_var(--brand)] transition-transform duration-700 group-hover:scale-x-100"
      />
    </motion.li>
  );
}

function CampusChapter() {
  return (
    <ScrollStage id="campus" className={SECTION}>
      <div
        className={`${SHELL} grid items-center gap-12 lg:grid-cols-[6fr_5fr] lg:gap-20`}
      >
        <Parallax distance={-26} className="order-2 lg:order-1">
          <div className="relative overflow-hidden rounded-3xl border border-white/[0.14] bg-transparent px-6 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.09)] backdrop-blur-[3px] sm:px-9">
            <Hairline />
            <ul className="divide-y divide-white/[0.1]">
              {BIT_PILLARS.map(({ label, icon }, i) => (
                <Pillar key={label} label={label} Icon={icon} i={i} />
              ))}
            </ul>
          </div>
        </Parallax>

        <Parallax distance={30} className="order-1 lg:order-2">
          <Kicker label="III · Heritage" />
          <h2>
            <WordsReveal text="Rooted in BIT Mesra," className={H2_PRIMARY} />
            <WordsReveal
              text="growing in Eastern India."
              className={H2_ACCENT}
              delay={0.2}
            />
          </h2>
          <Rise delay={0.3} className="mt-6 max-w-xl">
            <p className={BODY}>
              An extension of BIT Mesra fostering technical excellence, research
              culture, and holistic student growth in Eastern India.
            </p>
          </Rise>
          <Rise
            delay={0.4}
            className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4"
          >
            <Link href="/contact" className={LINK}>
              Connect <ArrowUpRight size={13} />
            </Link>
          </Rise>
        </Parallax>
      </div>
    </ScrollStage>
  );
}

/* ───────────────────────── 4 · choose your house + final call ───────────────────────── */

function FinaleChapter() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { house, setHouse } = useHouse();
  const isSignedIn = Boolean(user);
  const assignedHouse = isSignedIn && house !== "default" ? house : null;
  const registerHref = "/registrations";

  const pick = (h: (typeof HOUSES)[number]) => {
    // Only allow frontend theme preview when signed out; never persist to backend
    if (isSignedIn || authLoading) return;
    setHouse(h as Parameters<typeof setHouse>[0]);
  };

  return (
    <ScrollStage id="sponsors" className={`${SECTION} pb-28 sm:pb-40`}>
      <div className={`${SHELL} max-w-4xl text-center`}>
        <Kicker label="IV · The Sorting" centered />
        <h2>
          <WordsReveal text="Which house" className={H2_PRIMARY} />
          <WordsReveal
            text="are you in?"
            className={H2_ACCENT}
            delay={0.2}
          />
        </h2>
        <Rise delay={0.3} className="mx-auto mt-5 max-w-md">
          <p className={BODY}>
            {assignedHouse
              ? `You belong to House ${houseThemes[assignedHouse].name}. Other house crests are sealed.`
              : "Choose a crest to preview its colours across the castle."}
          </p>
        </Rise>

        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 sm:gap-x-8">
          {HOUSES.map((h, i) => {
            const active = String(house) === h;
            const blocked = isSignedIn && (!assignedHouse || h !== assignedHouse);
            return (
              <motion.li
                key={h}
                initial={{ opacity: 0, y: 36 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{
                  duration: 1.1,
                  delay: 0.1 + i * 0.12,
                  ease: EASE,
                }}
              >
                <motion.button
                  type="button"
                  disabled={blocked || authLoading}
                  aria-disabled={blocked || authLoading}
                  onClick={() => pick(h)}
                  aria-pressed={active}
                  aria-label={
                    blocked
                      ? `${h} crest is sealed for your account`
                      : active && isSignedIn
                        ? `Your assigned house: ${h}`
                        : `Preview the castle in ${h} colours`
                  }
                  whileHover={blocked ? undefined : { y: -6 }}
                  whileTap={blocked ? undefined : { scale: 0.95 }}
                  className={`group mx-auto flex flex-col items-center gap-3.5 outline-none ${
                    blocked
                      ? "cursor-not-allowed opacity-45"
                      : isSignedIn
                        ? "cursor-default"
                        : "cursor-pointer"
                  }`}
                >
                  <span
                    className={`relative grid size-24 place-items-center rounded-full border bg-transparent backdrop-blur-[3px] transition-all duration-500 sm:size-28 ${
                      active
                        ? "border-brand shadow-[0_0_40px_-4px_var(--brand)]"
                        : blocked
                          ? "border-white/10"
                          : "border-white/15 group-hover:border-white/40 group-focus-visible:border-white/45"
                    }`}
                  >
                    <Image
                      src={`/images/${h}.png`}
                      alt=""
                      width={160}
                      height={160}
                      sizes="96px"
                      className={`size-[68%] object-contain transition-all duration-500 ${
                        active
                          ? "scale-110 opacity-100"
                          : blocked
                            ? "opacity-45 grayscale"
                            : "opacity-70 group-hover:opacity-100"
                      }`}
                    />
                    {blocked && (
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -top-0.5 flex size-6 items-center justify-center rounded-full border border-white/15 bg-black/75 text-zinc-400"
                      >
                        <Lock size={11} />
                      </span>
                    )}
                  </span>
                  <span
                    className={`font-cinzel text-[12px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 ${
                      active
                        ? "text-fg-brand"
                        : blocked
                          ? "text-zinc-500"
                          : "text-zinc-400 group-hover:text-zinc-100"
                    }`}
                  >
                    {h}
                  </span>
                </motion.button>
              </motion.li>
            );
          })}
        </ul>

        <Rise
          delay={0.2}
          className="mt-14 flex flex-wrap items-center justify-center gap-3 sm:gap-4"
        >
          <span className="hs-wrap relative inline-flex">
            <span aria-hidden="true" className="hs-halo" />
            <Link
              href={registerHref}
              onPointerMove={trackGlow}
              onPointerEnter={trackGlow}
              onClick={(e) => {
                spellBurst(e);
                if (
                  e.metaKey ||
                  e.ctrlKey ||
                  e.shiftKey ||
                  e.button !== 0
                )
                  return;
                e.preventDefault();
                setTimeout(() => router.push(registerHref), 380);
              }}
              className={`${CTA_BASE} hs-cta--gold bg-brand text-brand-on hover:bg-brand-hover active:bg-brand-active`}
            >
              <WandIcon />
              <span>Registrations</span>
              <span aria-hidden="true" className="hs-sparks">
                <i />
                <i />
                <i />
              </span>
            </Link>
          </span>
          <Link
            href="/contact"
            onPointerMove={trackGlow}
            onPointerEnter={trackGlow}
            onClick={spellBurst}
            className={`${CTA_BASE} hs-cta--ghost text-zinc-100`}
          >
            <span>Partner with us</span>
            <ArrowUpRight size={15} className="hs-book shrink-0" />
          </Link>
        </Rise>
      </div>
    </ScrollStage>
  );
}

/* ───────────────────────── component ───────────────────────── */

export interface HogwartsScrollProps {
  children?: ReactNode;
  className?: string;
  /** @deprecated no longer used (the pinned 3D track is gone); kept so old call sites still compile */
  trackHeight?: string;
  /** @deprecated no longer used */
  mobileFallback?: boolean;
}

export function HogwartsScroll({
  children,
  className = "",
}: HogwartsScrollProps) {
  /* intro hand-off: the hero reveals once the shell is ready – signal as soon as fonts are in,
     or after a short safety delay */
  const { setReady } = useMagic();
  const setReadyRef = useRef(setReady);
  useEffect(() => {
    setReadyRef.current = setReady;
  }, [setReady]);
  useEffect(() => {
    let done = false;
    let alive = true;
    let afterFonts = 0;
    const signal = () => {
      if (done || !alive) return;
      done = true;
      setReadyRef.current(true);
      setHomeIntroCompleted(true);
    };
    const safety = window.setTimeout(signal, 900);
    void document.fonts?.ready.then(() => {
      afterFonts = window.setTimeout(signal, 150);
    });
    return () => {
      alive = false;
      window.clearTimeout(safety);
      window.clearTimeout(afterFonts);
    };
  }, []);

  return (
    <section
      className={`hs-scroll relative z-10 w-full -mt-[40svh] sm:-mt-[46svh] ${className}`}
      data-hogwarts-scroll="true"
    >
      <style dangerouslySetInnerHTML={{ __html: SPELL_CTA_CSS }} />
      {/* "Scroll to enter the castle" lands here */}
      <div
        id="journey"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-px w-px"
      />

      <TimelineChapter />
      <AboutChapter />
      <CampusChapter />
      <FinaleChapter />

      {children}
    </section>
  );
}

export default HogwartsScroll;
