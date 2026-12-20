"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useState,
  type CSSProperties,
} from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from "motion/react";
import {
  ArrowUpRight,
  BadgeCheck,
  Bird,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  Copy,
  Feather,
  Flame,
  Gamepad2,
  Music,
  GraduationCap,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
  WandSparkles,
} from "lucide-react";
import { useRegisteredEvents } from "@/components/events/use-registered-events";
import { useHouse } from "@/components/house-provider";
import { useRegistrationArrival } from "@/components/registration-arrival";
import type { AssignedHouse } from "@/lib/common-room/types";
import {
  houseFromValue,
  houseLogoFor,
  houseThemes,
  themeAttributeForHouse,
  type House,
} from "@/lib/houses";
import LogoutButton from "./logout-button";

interface DashboardProfile {
  full_name: string | null;
  college: string | null;
  phone: string | null;
  house: string | null;
  is_bit?: boolean;
  created_at?: string | null;
}

interface DashboardClientProps {
  userId: string;
  email: string;
  profile: DashboardProfile;
  createdAt?: string | null;
}

/* ───────────────────────── Motion presets ───────────────────────── */

const EASE = [0.16, 1, 0.3, 1] as const;

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

const stagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07, delayChildren: 0.04 },
  },
};

const VIEW = { once: true, amount: 0.12 } as const;

/* ───────────────────────── Static data ───────────────────────── */

const houseSymbols = {
  gryffindor: Flame,
  slytherin: Leaf,
  ravenclaw: Bird,
  hufflepuff: Sun,
} as const;

const houseLoreMeta: Record<
  AssignedHouse,
  { trait: string; founder: string; relic: string; chamber: string }
> = {
  gryffindor: {
    trait: "Courage & Nerve",
    founder: "Godric Gryffindor",
    relic: "Sword of Gryffindor",
    chamber: "Gryffindor Tower",
  },
  slytherin: {
    trait: "Ambition & Cunning",
    founder: "Salazar Slytherin",
    relic: "Locket of Slytherin",
    chamber: "Black Lake Dungeons",
  },
  ravenclaw: {
    trait: "Wit & Wisdom",
    founder: "Rowena Ravenclaw",
    relic: "Lost Diadem",
    chamber: "Ravenclaw West Tower",
  },
  hufflepuff: {
    trait: "Loyalty & Dedication",
    founder: "Helga Hufflepuff",
    relic: "Helga's Golden Cup",
    chamber: "Great Kitchen Vaults",
  },
};

const chambers = [
  {
    href: "/events",
    label: "Festival Events",
    detail: "Hackathons, robotics, esports & cultural nights.",
    Icon: CalendarDays,
  },
  {
    href: "/delegate",
    label: "Delegate Enclave",
    detail: "Delegate passes, solo or group — solo events free.",
    Icon: Users,
  },
  {
    href: "/marauders-map",
    label: "Marauder's Map",
    detail: "Campus pathways and venue waypoints.",
    Icon: Compass,
  },
  {
    href: "/accommodation",
    label: "Guest Quarters",
    detail: "Stays, passes & arrival details.",
    Icon: ShieldCheck,
  },
  {
    href: "/core",
    label: "Organising Council",
    detail: "Coordinators, leads & help desks.",
    Icon: Code2,
  },
  {
    href: "/contact",
    label: "The Owlery",
    detail: "Send enquiries to the Technika desk.",
    Icon: Feather,
  },
] as const;

const categoryIcons = { Technical: Code2, Cultural: Music, Fun: Gamepad2 };

/* ───────────────────────── Background ───────────────────────── */

const BOOK_H = [38, 30, 44, 34, 40, 28, 46, 36, 32, 42, 30, 38];
const BOOK_W = [10, 8, 12, 9, 11, 8, 12, 10, 9, 11, 8, 10];

const SHELF_BOOKS = [0, 1, 2].flatMap((r) => {
  let x = 2;
  return BOOK_H.map((_, i) => {
    const k = (i + r * 3) % 12;
    const w = BOOK_W[k];
    const h = BOOK_H[k] + (r % 2) * 4;
    const book = {
      x,
      y: 100 + r * 105 - h,
      w,
      h,
      themed: k % 4 === 0,
      o: 0.55 + (k % 3) * 0.15,
    };
    x += w + 1;
    return book;
  });
});

const CANDLES = [
  { l: "6%", t: "12%", d: "0s", s: 5.2, show: true },
  { l: "27%", t: "7%", d: "-1.4s", s: 6.4, show: true },
  { l: "52%", t: "15%", d: "-2.8s", s: 5.8, show: false },
  { l: "74%", t: "9%", d: "-0.7s", s: 6.8, show: true },
  { l: "92%", t: "20%", d: "-3.3s", s: 5.5, show: true },
  { l: "15%", t: "46%", d: "-2.1s", s: 6.2, show: false },
  { l: "84%", t: "52%", d: "-4s", s: 5.9, show: false },
  { l: "40%", t: "74%", d: "-1s", s: 6.6, show: false },
] as const;

function Shelf({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 136 315"
      preserveAspectRatio="xMinYMax meet"
      className={`absolute bottom-0 h-[62vh] max-h-[560px] w-[92px] sm:w-[150px] ${
        flip ? "right-0 -scale-x-100" : "left-0"
      }`}
      aria-hidden="true"
    >
      {SHELF_BOOKS.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width={b.w}
          height={b.h}
          rx="1"
          style={{
            fill: b.themed ? "var(--brand)" : "#3a1f10",
            fillOpacity: b.themed ? 0.4 : b.o,
          }}
        />
      ))}
      {[0, 1, 2].map((r) => (
        <rect
          key={r}
          x="0"
          y={100 + r * 105}
          width="136"
          height="5"
          fill="#4a2a16"
          fillOpacity="0.9"
        />
      ))}
    </svg>
  );
}

function CozyBackground({ reduced }: { reduced: boolean }) {
  const { scrollY } = useScroll();
  const yFar = useTransform(scrollY, [0, 1500], [0, -50]);
  const yMid = useTransform(scrollY, [0, 1500], [0, -130]);
  const yNear = useTransform(scrollY, [0, 1500], [0, -280]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden bg-[#0b0705]"
      style={
        {
          "--warm": "color-mix(in srgb, var(--brand) 30%, #ff9a3c)",
        } as CSSProperties
      }
    >
      <style>{`
        @keyframes dbFloat{0%,100%{transform:translate3d(0,0,0)}50%{transform:translate3d(0,-12px,0)}}
        @keyframes dbFlicker{0%,100%{opacity:.95;transform:scale(1)}45%{opacity:.6;transform:scale(.86)}70%{opacity:.85;transform:scale(1.05)}}
        @keyframes dbFire{0%,100%{opacity:.7}50%{opacity:1}}
        .db-float{animation:dbFloat var(--s,6s) ease-in-out infinite}
        .db-flicker{animation:dbFlicker 1.9s ease-in-out infinite}
        .db-fire{animation:dbFire 4.5s ease-in-out infinite}
        @media (prefers-reduced-motion:reduce){.db-float,.db-flicker,.db-fire{animation:none}}
      `}</style>

      {/* Warm wall tint reacting to house theme */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            "radial-gradient(70% 50% at 82% 8%, color-mix(in srgb, var(--brand) 22%, transparent), transparent 70%)",
            "radial-gradient(60% 45% at 10% 55%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 75%)",
            "linear-gradient(180deg, #150c08 0%, #0d0806 55%, #080504 100%)",
          ].join(","),
        }}
      />

      {/* FAR — arched window, moonbeam, stars */}
      <motion.div
        className="absolute inset-x-0 top-0 -bottom-20 will-change-transform"
        style={reduced ? undefined : { y: yFar }}
      >
        <div
          className="absolute inset-0 opacity-60"
          style={{
            backgroundImage: [
              "radial-gradient(1.5px 1.5px at 12% 18%, #fff7e0, transparent)",
              "radial-gradient(1px 1px at 30% 8%, #fff7e0, transparent)",
              "radial-gradient(1.5px 1.5px at 58% 24%, #fff7e0, transparent)",
              "radial-gradient(1px 1px at 70% 6%, #fff7e0, transparent)",
              "radial-gradient(1px 1px at 90% 30%, #fff7e0, transparent)",
              "radial-gradient(1px 1px at 44% 38%, #fff7e0, transparent)",
            ].join(","),
          }}
        />
        <div
          className="absolute right-[6%] top-[10vh] h-[78vh] w-[42vw] max-w-[520px] opacity-50"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in srgb, var(--brand) 26%, transparent), transparent 85%)",
            clipPath: "polygon(36% 0, 64% 0, 100% 100%, 0 100%)",
          }}
        />
        <svg
          viewBox="0 0 120 200"
          className="absolute right-[10%] top-[4vh] w-24 sm:w-36"
        >
          <defs>
            <linearGradient id="dbMoon" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0"
                style={{ stopColor: "var(--brand)", stopOpacity: 0.85 }}
              />
              <stop
                offset="1"
                style={{ stopColor: "var(--accent)", stopOpacity: 0.25 }}
              />
            </linearGradient>
          </defs>
          <path d="M10 200V70a50 50 0 0 1 100 0v130z" fill="url(#dbMoon)" />
          <path
            d="M10 200V70a50 50 0 0 1 100 0v130zM60 20v180M10 95h100M10 145h100"
            fill="none"
            stroke="#3a1f10"
            strokeWidth="4"
          />
        </svg>
      </motion.div>

      {/* MID — bookshelves + house banners */}
      <motion.div
        className="absolute inset-x-0 top-0 -bottom-40 will-change-transform"
        style={reduced ? undefined : { y: yMid }}
      >
        <Shelf />
        <Shelf flip />
        <div
          className="absolute left-[18%] top-0 hidden h-40 w-12 opacity-70 md:block"
          style={{
            background:
              "linear-gradient(180deg, var(--brand), color-mix(in srgb, var(--brand) 45%, #000))",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)",
          }}
        />
        <div
          className="absolute right-[26%] top-0 hidden h-28 w-9 opacity-50 lg:block"
          style={{
            background:
              "linear-gradient(180deg, var(--accent), color-mix(in srgb, var(--accent) 45%, #000))",
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)",
          }}
        />
      </motion.div>

      {/* NEAR — floating candles */}
      <motion.div
        className="absolute inset-x-0 top-0 -bottom-72 will-change-transform"
        style={reduced ? undefined : { y: yNear }}
      >
        {CANDLES.map((c, i) => (
          <div
            key={i}
            className={`db-float absolute ${c.show ? "" : "hidden sm:block"}`}
            style={
              {
                left: c.l,
                top: c.t,
                animationDelay: c.d,
                "--s": `${c.s}s`,
              } as CSSProperties
            }
          >
            <div
              className="absolute -left-8 -top-9 h-[70px] w-[70px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, color-mix(in srgb, var(--warm) 38%, transparent), transparent 68%)",
              }}
            />
            <div
              className="db-flicker relative mx-auto h-3 w-1.5 rounded-full bg-amber-200"
              style={{ boxShadow: "0 0 8px 2px rgba(255,190,90,.85)" }}
            />
            <div className="mx-auto h-6 w-2 rounded-sm bg-gradient-to-b from-amber-50 to-amber-200/80 opacity-90" />
          </div>
        ))}
      </motion.div>

      {/* Fireplace glow */}
      <div
        className="db-fire absolute inset-x-0 bottom-0 h-[55vh]"
        style={{
          background:
            "radial-gradient(60% 80% at 50% 108%, color-mix(in srgb, var(--warm) 42%, transparent), transparent 70%)",
        }}
      />

      {/* Vignette keeps content readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, transparent 35%, rgba(6,3,2,0.72) 100%)",
        }}
      />
    </div>
  );
}

/* ───────────────────────── Page ───────────────────────── */

const card =
  "relative overflow-hidden rounded-3xl border border-brand-border/70 bg-[#130c08]/88 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.9)]";

export default function DashboardClient({
  userId,
  email,
  profile,
  createdAt,
}: DashboardClientProps) {
  const { house: contextHouse, setHouse } = useHouse();
  const { enterCommonRoom } = useRegistrationArrival();
  const prefersReduced = useReducedMotion() === true;
  const { loading: registrationsLoading, error: registrationsError, registrations: registeredEvents } = useRegisteredEvents(userId);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const dbHouse = houseFromValue(profile.house);
  const ctxHouse = houseFromValue(contextHouse);
  const activeHouse: House =
    (dbHouse && dbHouse !== "default" ? dbHouse : null) ||
    (ctxHouse && ctxHouse !== "default" ? ctxHouse : null) ||
    "default";
  const theme = houseThemes[activeHouse];
  const assignedHouse: AssignedHouse | null =
    activeHouse !== "default" ? activeHouse : null;

  useEffect(() => {
    if (assignedHouse && contextHouse !== assignedHouse) {
      setHouse(assignedHouse);
    }
  }, [assignedHouse, contextHouse, setHouse]);

  const displayName = profile.full_name?.trim() || "Wizard";
  const firstName = displayName.split(/\s+/)[0] || "Wizard";
  const ActiveHouseIcon = assignedHouse
    ? houseSymbols[assignedHouse]
    : Sparkles;
  const lore = assignedHouse ? houseLoreMeta[assignedHouse] : null;

  const joinedLabel = createdAt
    ? new Date(createdAt).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  const profileFields = [
    { label: "Full Name", value: displayName, copyable: false, Icon: User },
    {
      label: "College",
      value: profile.college?.trim() || "BIT Patna",
      copyable: false,
      Icon: GraduationCap,
    },
    { label: "Email", value: email, copyable: true, Icon: Mail },
    {
      label: "Phone",
      value: profile.phone?.trim() || "Not provided",
      copyable: Boolean(profile.phone?.trim()),
      Icon: Phone,
    },
  ] as const;

  const triggerCommonRoom = () => {
    void enterCommonRoom(
      assignedHouse
        ? { id: userId, displayName, house: assignedHouse }
        : undefined,
    );
  };

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      /* clipboard permission denied — ignore */
    }
  };

  const init = prefersReduced ? false : "hidden";

  return (
    <main
      className="relative min-h-screen overflow-x-clip px-4 pb-20 pt-24 text-zinc-100 sm:px-6 lg:px-8"
      data-theme={themeAttributeForHouse(activeHouse)}
      data-house={activeHouse}
    >
      <CozyBackground reduced={prefersReduced} />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-6 sm:gap-8">
        {/* ── 1. Profile + House (top) ── */}
        <motion.section
          variants={fadeUp}
          initial={init}
          animate="visible"
          className={`${card} p-5 sm:p-8 lg:p-10`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 top-0 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--brand), transparent)",
            }}
          />

          <div className="grid items-center gap-7 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-jakarta inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-soft px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-fg-brand">
                  <ActiveHouseIcon size={12} />
                  {theme.name}
                </span>
                {profile.is_bit && (
                  <span className="font-jakarta inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-200">
                    <BadgeCheck size={12} className="text-fg-brand" />
                    BIT Patna Student
                  </span>
                )}
                {joinedLabel && (
                  <span className="font-jakarta inline-flex items-center rounded-full border border-white/10 bg-white/[0.02] px-3 py-1 text-[10.5px] text-zinc-400">
                    Since {joinedLabel}
                  </span>
                )}
              </div>

              <h1 className="font-cinzel text-3xl leading-[1.08] text-[#f7f2e7] sm:text-5xl lg:text-6xl">
                Welcome back,{" "}
                <em className="block font-serif text-4xl font-medium italic text-fg-brand sm:text-6xl lg:text-[4rem]">
                  {firstName}.
                </em>
              </h1>

              <p className="max-w-xl font-jakarta text-[14.5px] leading-[1.7] text-zinc-300/90 sm:text-[15.5px]">
                Pull up a chair by the fire. Your house is {theme.name} — step
                into the Common Room or check the trials you&apos;ve entered
                below.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {assignedHouse && (
                  <button
                    type="button"
                    onClick={triggerCommonRoom}
                    className="font-jakarta inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-brand px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-brand-on shadow-glow-brand transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-hover active:translate-y-0 active:scale-[0.97]"
                  >
                    <BookOpen size={15} />
                    Open Common Room
                  </button>
                )}
                <Link
                  href="/events"
                  className="group font-jakarta inline-flex items-center gap-2 rounded-full border border-brand-border bg-white/[0.03] px-5 py-3.5 text-[12px] font-semibold uppercase tracking-[0.16em] text-zinc-100 transition-all duration-200 hover:border-brand hover:bg-brand-soft active:scale-[0.97]"
                >
                  Explore Events
                  <ArrowUpRight
                    size={15}
                    className="text-fg-brand transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            </div>

            {/* House card */}
            <div className="lg:col-span-5">
              <div className="group relative flex flex-col items-center rounded-3xl border border-brand-border bg-black/30 p-6 text-center transition-colors duration-300 hover:bg-black/40 sm:p-7">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border border-brand-border bg-brand-soft p-3 transition-transform duration-500 group-hover:scale-105 sm:h-28 sm:w-28">
                  <Image
                    src={houseLogoFor(activeHouse)}
                    width={96}
                    height={96}
                    alt={theme.name}
                    priority
                    className="h-full w-full object-contain drop-shadow-[0_8px_16px_rgba(0,0,0,0.85)]"
                  />
                </div>
                <span className="mt-4 font-jakarta text-[10px] font-semibold uppercase tracking-[0.24em] text-fg-brand">
                  {lore ? lore.trait : "Technika House"}
                </span>
                <h2 className="font-cinzel text-2xl font-medium text-[#f7f2e7] sm:text-[1.7rem]">
                  {theme.name}
                </h2>
                <p className="max-w-xs font-serif text-sm italic text-zinc-400">
                  {theme.motto}
                </p>
                {lore && (
                  <div className="mt-5 grid w-full grid-cols-2 gap-2.5 border-t border-white/10 pt-4 text-left">
                    {[
                      ["Founder", lore.founder],
                      ["Sanctuary", lore.chamber],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2"
                      >
                        <span className="block font-jakarta text-[9.5px] uppercase tracking-wider text-zinc-400">
                          {k}
                        </span>
                        <span className="font-jakarta text-[12px] font-medium text-zinc-100">
                          {v}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Details ledger */}
          <div className="mt-7 grid gap-3 border-t border-white/[0.09] pt-6 sm:grid-cols-2 lg:grid-cols-4">
            {profileFields.map(({ label, value, copyable, Icon }) => {
              const isCopied = copiedField === label;
              return (
                <div
                  key={label}
                  className="flex min-w-0 flex-col gap-1.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-border"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-jakarta text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                      <Icon size={12} className="text-fg-brand" />
                      {label}
                    </span>
                    {copyable && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(label, value)}
                        aria-label={`Copy ${label}`}
                        className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-jakarta text-[10px] text-zinc-400 transition-colors hover:bg-white/[0.07] hover:text-fg-brand active:scale-95"
                      >
                        {isCopied ? (
                          <>
                            <Check size={11} className="text-emerald-400" />
                            <span className="text-emerald-300">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <span
                    title={value}
                    className="truncate font-jakarta text-sm font-medium text-zinc-100"
                  >
                    {value}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ── 2. Registered events + Acceptance letter ── */}
        <section className="grid gap-6 lg:grid-cols-12">
          <motion.div
            variants={fadeUp}
            initial={init}
            whileInView="visible"
            viewport={VIEW}
            className={`${card} p-5 sm:p-7 lg:col-span-8`}
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] pb-4">
              <div className="flex items-center gap-3">
                <h2 className="font-cinzel text-xl font-medium text-[#f7f2e7] sm:text-2xl">
                  Your Registered Events
                </h2>
                <span className="rounded-full border border-brand-border/60 bg-brand-soft px-2.5 py-0.5 font-jakarta text-[11px] font-semibold text-fg-brand">
                  {registrationsLoading || registrationsError ? "—" : registeredEvents.length}
                </span>
              </div>
              <Link
                href="/events"
                className="group inline-flex items-center gap-1 font-jakarta text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-brand transition-opacity hover:opacity-80"
              >
                Browse
                <ChevronRight
                  size={14}
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>
            </div>

            {registrationsLoading || registrationsError ? (
              <p role="status" className="font-jakarta text-sm text-zinc-400">
                {registrationsLoading ? "Loading your registered events…" : "Could not load your registered events. Refresh to try again."}
              </p>
            ) : registeredEvents.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-border bg-brand-soft text-fg-brand">
                  <ScrollText size={20} />
                </span>
                <p className="font-cinzel text-lg text-[#f7f2e7]">
                  No trials entered yet
                </p>
                <p className="max-w-xs font-jakarta text-xs text-zinc-400">
                  Events you register for will appear here.
                </p>
                <Link
                  href="/events"
                  className="mt-1 rounded-full bg-brand px-5 py-2.5 font-jakarta text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-on transition-all hover:bg-brand-hover active:scale-95"
                >
                  Find an event
                </Link>
              </div>
            ) : (
              <motion.ul
                variants={stagger}
                initial={init}
                whileInView="visible"
                viewport={VIEW}
                className="flex flex-col gap-3"
              >
                {registeredEvents.map(({ id, event, status }) => {
                  const Icon = event ? categoryIcons[event.category] : ScrollText;
                  const schedule = event && [event.date, event.time]
                    .filter((value) => value !== "TBD")
                    .join(" · ");
                  return (
                    <motion.li key={id} variants={fadeUp}>
                      <Link
                        href="/events"
                        className="group flex items-center gap-3.5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-border hover:bg-white/[0.05] active:scale-[0.99] sm:gap-4 sm:p-4"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-fg-brand transition-transform duration-200 group-hover:scale-105 sm:h-12 sm:w-12">
                          <Icon size={19} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                            <h3 className="truncate font-cinzel text-base text-[#f5efe2] transition-colors group-hover:text-fg-brand">
                              {event?.name ?? id}
                            </h3>
                            <span className="font-jakarta text-[9.5px] uppercase tracking-[0.18em] text-zinc-500">
                              {event?.category}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 font-jakarta text-xs text-zinc-400">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock size={12} className="text-fg-brand" />
                              {schedule || "Schedule TBD"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin size={12} className="text-fg-brand" />
                              {event?.venue ?? "Venue TBD"}
                            </span>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 font-jakarta text-[10px] font-semibold uppercase tracking-wider ${
                            status === "confirmed"
                              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-300"
                              : "border-amber-400/30 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {status.replace("_", " ")}
                        </span>
                        <ChevronRight
                          size={16}
                          className="shrink-0 text-zinc-500 transition-all duration-200 group-hover:translate-x-1 group-hover:text-fg-brand"
                        />
                      </Link>
                    </motion.li>
                  );
                })}
              </motion.ul>
            )}
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial={init}
            whileInView="visible"
            viewport={VIEW}
            className={`${card} flex flex-col justify-between gap-5 p-5 sm:p-7 lg:col-span-4`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 font-jakarta text-[10px] font-semibold uppercase tracking-[0.22em] text-fg-brand">
                  <Feather size={12} />
                  Owlery Post
                </span>
                <h2 className="mt-1.5 font-cinzel text-xl font-medium text-[#f7f2e7] sm:text-2xl">
                  Acceptance Letter
                </h2>
              </div>
              <WandSparkles size={18} className="shrink-0 text-fg-brand" />
            </div>

            <div className="flex items-center gap-3.5 rounded-2xl border border-brand-border/60 bg-black/35 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-fg-brand">
                <ScrollText size={20} />
              </span>
              <div className="min-w-0">
                <p className="truncate font-cinzel text-sm text-fg-brand">
                  Sealed for {displayName}
                </p>
                <p className="mt-0.5 font-jakarta text-xs text-zinc-400">
                  House crest & common room pass.
                </p>
              </div>
            </div>

            {assignedHouse && (
              <button
                type="button"
                onClick={triggerCommonRoom}
                className="group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-brand-border bg-brand-soft px-4 py-2.5 font-jakarta text-[11px] font-semibold uppercase tracking-[0.16em] text-fg-brand transition-all hover:border-brand hover:bg-brand hover:text-brand-on active:scale-[0.97]"
              >
                Unseal
                <ArrowUpRight
                  size={13}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>
            )}
          </motion.div>
        </section>

        {/* ── 3. Quick chambers ── */}
        <motion.section
          variants={stagger}
          initial={init}
          whileInView="visible"
          viewport={VIEW}
          className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {chambers.map(({ href, label, detail, Icon }) => (
            <motion.div key={href} variants={fadeUp}>
              <Link
                href={href}
                className="group flex h-full flex-col gap-4 rounded-2xl border border-white/[0.09] bg-[#130c08]/88 p-5 transition-all duration-200 hover:-translate-y-1 hover:border-brand-border hover:bg-[#1a110b] active:translate-y-0 active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-fg-brand transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                  <Icon size={17} />
                </span>
                <div>
                  <h3 className="font-cinzel text-[15px] font-medium text-[#f5efe2] transition-colors group-hover:text-fg-brand">
                    {label}
                  </h3>
                  <p className="mt-1 font-jakarta text-xs leading-relaxed text-zinc-400">
                    {detail}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </motion.section>

        {/* ── 4. Sign out (bottom) ── */}
        <motion.section
          variants={fadeUp}
          initial={init}
          whileInView="visible"
          viewport={VIEW}
          className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#130c08]/80 px-5 py-4 text-center sm:flex-row sm:px-7 sm:text-left"
        >
          <p className="font-serif text-sm italic text-zinc-400">
            Done for the evening? The fire will keep burning for you.
          </p>
          <LogoutButton className="w-full sm:w-auto" />
        </motion.section>
      </div>
    </main>
  );
}
