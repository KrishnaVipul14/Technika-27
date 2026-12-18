"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, PointerEvent, ReactNode } from "react";
import {
  Globe,
  Link2,
  Mail,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Github, Instagram, Linkedin } from "./brand-icons";
import type { SocialIcon } from "./brand-icons";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { MotionValue, Variants } from "motion/react";
import type { Developer, DeveloperSocial, SocialKind } from "@/lib/developers";
import { getLogoPalette } from "@/components/dynamic-loading/house-palette"; // adjust the path if the palette file lives elsewhere
import { BlinkCursor, shortHash, useScramble, useTyped } from "./utils";

/* ───────────── constants ───────────── */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FACE: CSSProperties = {
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
};

const FRAME_GRADIENT =
  "linear-gradient(145deg, color-mix(in srgb, var(--dev-top) 60%, transparent), rgba(255,255,255,0.07) 38%, rgba(255,255,255,0.04) 62%, color-mix(in srgb, var(--dev-bot) 50%, transparent))";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--dev-top)]";

const SOCIAL_META: Record<SocialKind, { label: string; Icon: LucideIcon | SocialIcon }> = {
  github: { label: "GitHub", Icon: Github },
  linkedin: { label: "LinkedIn", Icon: Linkedin },
  instagram: { label: "Instagram", Icon: Instagram },
  portfolio: { label: "Portfolio", Icon: Globe },
  email: { label: "Email", Icon: Mail },
  other: { label: "Link", Icon: Link2 },
};

const COMMIT_VERBS = ["feat", "feat", "fix", "perf", "style"];

const SOCIAL_LIST: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};
const SOCIAL_ITEM: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.8 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 300, damping: 18 },
  },
};

const BACK_PARENT: Variants = {
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.28 } },
  hide: { transition: { staggerChildren: 0.02, staggerDirection: -1 } },
};
const BACK_LINE: Variants = {
  hide: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE } },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

/* ───────────── card ───────────── */

export function DeveloperCard({
  dev,
  index = 0,
}: {
  dev: Developer;
  index?: number;
}) {
  const reduced = useReducedMotion() ?? false;
  const ref = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [tilting, setTilting] = useState(false);
  const [flashKey, setFlashKey] = useState(0);

  // 3D tilt and spotlight follow the pointer on hover; reset cleanly to crisp 2D at rest
  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const rotateX = useSpring(tiltX, { stiffness: 220, damping: 22, mass: 0.5 });
  const rotateY = useSpring(tiltY, { stiffness: 220, damping: 22, mass: 0.5 });
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const spotlight = useMotionTemplate`radial-gradient(320px circle at ${mx}px ${my}px, color-mix(in srgb, var(--dev-mid) 22%, transparent), transparent 70%)`;
  const photoX = useTransform(rotateY, [-8, 8], [-6, 6]);
  const photoY = useTransform(rotateX, [-6, 6], [5, -5]);

  const { display, run } = useScramble(dev.name);

  const bio =
    dev.bio ?? "Writes spells in TypeScript so muggles don't have to.";
  const typedBio = useTyped(bio, { play: flipped, delay: 0.55, cps: 45 });

  const toggle = useCallback(() => {
    setFlipping(true);
    setFlipped((f) => !f);
    setFlashKey((k) => k + 1);
  }, []);

  const onPointerEnter = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    setHovered(true);
    if (!reduced) setTilting(true);
    run(0.65);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = e.clientX - r.left;
    const py = e.clientY - r.top;
    mx.set(px);
    my.set(py);
    if (reduced) return;
    if (!tilting) setTilting(true);
    tiltY.set((px / r.width - 0.5) * 16);
    tiltX.set((0.5 - py / r.height) * 12);
  };

  const onPointerLeave = () => {
    setHovered(false);
    tiltX.set(0);
    tiltY.set(0);
  };

  // Drop 3D perspective layer once springs settle back to 0 so resting text stays razor sharp
  const maybeSettle = useCallback(() => {
    if (
      !hovered &&
      Math.abs(rotateX.get()) < 0.04 &&
      Math.abs(rotateY.get()) < 0.04
    ) {
      setTilting(false);
    }
  }, [hovered, rotateX, rotateY]);

  useEffect(() => {
    const offX = rotateX.on("change", maybeSettle);
    const offY = rotateY.on("change", maybeSettle);
    return () => {
      offX();
      offY();
    };
  }, [rotateX, rotateY, maybeSettle]);

  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    toggle();
  };

  // A card can wear its own house colours, otherwise it uses the site's current house
  const houseVars = dev.house
    ? ({
        "--dev-top": getLogoPalette(dev.house).top,
        "--dev-mid": getLogoPalette(dev.house).mid,
        "--dev-bot": getLogoPalette(dev.house).bottom,
      } as CSSProperties)
    : undefined;

  const isTilt3d = !reduced && (hovered || tilting);
  const isFlip3d = !reduced && (flipped || flipping);

  return (
    <motion.div
      ref={ref}
      role="group"
      aria-label={`${dev.name}, developer`}
      style={houseVars}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.45,
        delay: 0.14 + (index % 3) * 0.07,
        ease: EASE,
      }}
      onViewportEnter={() => run(0.9)}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onClick={onClick}
      className="relative cursor-pointer [-webkit-tap-highlight-color:transparent]"
    >
      <motion.div
        style={
          isTilt3d ? { rotateX, rotateY, transformPerspective: 1100 } : undefined
        }
        whileTap={reduced ? undefined : { scale: 0.985 }}
        className="relative"
      >
        <motion.div
          className="grid"
          initial={false}
          animate={reduced ? undefined : { rotateY: flipped ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 20, mass: 0.9 }}
          onAnimationComplete={() => {
            setFlipping(false);
            maybeSettle();
          }}
          style={
            isFlip3d
              ? {
                  transformPerspective: 1100,
                  transformStyle: "preserve-3d",
                }
              : undefined
          }
        >
          {/* ───── front ───── */}
          <div
            className="col-start-1 row-start-1"
            style={
              isFlip3d
                ? FACE
                : flipped
                  ? { display: "none" }
                  : undefined
            }
            aria-hidden={flipped}
          >
            <Frame>
              <Spotlight spotlight={spotlight} active={hovered} />
              <TopBar
                filename={`${dev.slug}.spell.ts`}
                right={dev.year}
                snitch={hovered}
              />
              <Photo
                dev={dev}
                hovered={hovered}
                active3d={isTilt3d}
                x={photoX}
                y={photoY}
              />

              <div className="flex flex-1 flex-col p-3 sm:p-3.5">
                <h3 className="font-mono text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                  <span className="sr-only">{dev.name}</span>
                  <motion.span aria-hidden>{display}</motion.span>
                </h3>

                <ul
                  className="mt-2 flex flex-wrap gap-1"
                  aria-label="Contributions"
                >
                  {dev.contribution.map((c) => (
                    <motion.li
                      key={c}
                      whileHover={{ y: -2 }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 20,
                      }}
                      className="rounded border px-1.5 py-0.5 font-mono text-[10px]"
                      style={{
                        borderColor:
                          "color-mix(in srgb, var(--dev-mid) 35%, transparent)",
                        background:
                          "color-mix(in srgb, var(--dev-mid) 10%, transparent)",
                        color: "var(--dev-top)",
                      }}
                    >
                      <span className="opacity-50">&lt;</span>
                      {c}
                      <span className="opacity-50"> /&gt;</span>
                    </motion.li>
                  ))}
                </ul>

                <CodeBlock dev={dev} />

                <div className="mt-3 flex items-center gap-1.5">
                  <motion.ul
                    className="flex flex-wrap gap-1.5"
                    variants={SOCIAL_LIST}
                    initial="hidden"
                    whileInView="show"
                    viewport={{ once: true }}
                    aria-label={`${dev.name} on the web`}
                  >
                    {dev.socials.map((s) => (
                      <SocialLink
                        key={s.kind + s.href}
                        social={s}
                        name={dev.name}
                        focusable={!flipped}
                      />
                    ))}
                  </motion.ul>

                  <button
                    type="button"
                    onClick={toggle}
                    tabIndex={flipped ? -1 : 0}
                    aria-pressed={flipped}
                    aria-label={`Open README for ${dev.name}`}
                    className={`ml-auto inline-flex items-center gap-1 rounded border border-white/10 px-2 py-1 font-mono text-[10px] text-slate-400 transition-colors hover:border-white/25 hover:text-slate-100 ${FOCUS}`}
                  >
                    <RotateCw className="h-2.5 w-2.5" aria-hidden />
                    README
                  </button>
                </div>
              </div>
            </Frame>
          </div>

          {/* ───── back ───── */}
          <div
            className="col-start-1 row-start-1"
            style={
              isFlip3d
                ? { ...FACE, transform: "rotateY(180deg)" }
                : flipped
                  ? undefined
                  : { display: "none" }
            }
            aria-hidden={!flipped}
          >
            <Frame>
              <TopBar filename="README.md" right={dev.year} snitch={false} />
              <motion.div
                className="flex flex-1 flex-col gap-2 p-3 font-mono text-[11px] leading-[1.15rem] sm:p-3.5"
                variants={BACK_PARENT}
                initial={false}
                animate={flipped ? "show" : "hide"}
              >
                <motion.p variants={BACK_LINE} className="text-slate-500">
                  <Prompt /> cat README.md
                </motion.p>
                <motion.p
                  variants={BACK_LINE}
                  className="min-h-[4rem] text-slate-200"
                >
                  <motion.span>{typedBio}</motion.span>
                  <BlinkCursor className="text-[color:var(--dev-top)]" />
                </motion.p>

                <motion.p variants={BACK_LINE} className="text-slate-500">
                  <Prompt /> git log --author=&quot;{dev.name.split(" ")[0]}
                  &quot; --oneline
                </motion.p>
                <motion.ul variants={BACK_LINE} className="space-y-1">
                  {dev.contribution.map((c) => {
                    const hash = shortHash(`${dev.slug}:${c}`);
                    const verb =
                      COMMIT_VERBS[
                        parseInt(hash.slice(0, 2), 16) % COMMIT_VERBS.length
                      ];
                    return (
                      <li key={c} className="flex gap-2">
                        <span style={{ color: "var(--dev-top)" }}>{hash}</span>
                        <span className="text-slate-500">{verb}:</span>
                        <span className="text-slate-200">{c}</span>
                      </li>
                    );
                  })}
                </motion.ul>

                <motion.p variants={BACK_LINE} className="text-slate-500">
                  <Prompt /> echo $STATUS
                </motion.p>
                <motion.p variants={BACK_LINE} className="text-slate-300">
                  Mischief managed.
                </motion.p>

                <motion.div
                  variants={BACK_LINE}
                  className="mt-auto flex justify-end pt-1"
                >
                  <button
                    type="button"
                    onClick={toggle}
                    tabIndex={flipped ? 0 : -1}
                    aria-label={`Close README for ${dev.name}`}
                    className={`inline-flex items-center gap-1 rounded border border-white/10 px-2 py-1 text-[10px] text-slate-400 transition-colors hover:border-white/25 hover:text-slate-100 ${FOCUS}`}
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden />
                    Back
                  </button>
                </motion.div>
              </motion.div>
            </Frame>
          </div>
        </motion.div>

        {/* a soft flash each time the card is opened or closed */}
        {flashKey > 0 && !reduced && (
          <motion.span
            key={flashKey}
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-2xl mix-blend-screen"
            style={{
              background:
                "radial-gradient(circle at 50% 40%, var(--dev-top), transparent 62%)",
            }}
            initial={{ opacity: 0.5, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.35 }}
            transition={{ duration: 0.75, ease: "easeOut" }}
          />
        )}
      </motion.div>
    </motion.div>
  );
}

/* ───────────── pieces ───────────── */

function Frame({ children }: { children: ReactNode }) {
  return (
    <div
      className="h-full rounded-2xl p-px"
      style={{ background: FRAME_GRADIENT }}
    >
      <div className="relative flex h-full flex-col overflow-hidden rounded-[15px] bg-[#080a11]/90">
        {children}
      </div>
    </div>
  );
}

function Spotlight({
  spotlight,
  active,
}: {
  spotlight: MotionValue<string>;
  active: boolean;
}) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10"
      style={{ background: spotlight }}
      initial={false}
      animate={{ opacity: active ? 1 : 0 }}
      transition={{ duration: 0.3 }}
    />
  );
}

function Prompt() {
  return <span style={{ color: "var(--dev-mid)" }}>$</span>;
}

/** Window chrome. The three dots wear the house colours; a tiny Snitch zips across on hover. */
function TopBar({
  filename,
  right,
  snitch,
}: {
  filename: string;
  right: string;
  snitch: boolean;
}) {
  return (
    <div className="relative flex items-center gap-2.5 border-b border-white/[0.06] px-3 py-2 font-mono text-[10px] text-slate-500">
      <span className="flex gap-1" aria-hidden>
        <span
          className="block h-2 w-2 rounded-full"
          style={{ background: "var(--dev-top)" }}
        />
        <span
          className="block h-2 w-2 rounded-full"
          style={{ background: "var(--dev-mid)" }}
        />
        <span
          className="block h-2 w-2 rounded-full"
          style={{ background: "var(--dev-bot)" }}
        />
      </span>
      <span className="truncate">{filename}</span>
      <span className="ml-auto shrink-0">{right}</span>
      <motion.span
        aria-hidden
        className="pointer-events-none absolute top-1 text-[10px]"
        style={{ color: "var(--dev-top)" }}
        initial={false}
        animate={
          snitch
            ? {
                left: ["-6%", "104%"],
                y: [0, -3, 2, -2, 0],
                opacity: [0, 1, 1, 1, 0],
              }
            : { opacity: 0 }
        }
        transition={
          snitch
            ? {
                duration: 1.6,
                ease: "easeInOut",
                repeat: Infinity,
                repeatDelay: 0.4,
              }
            : { duration: 0.2 }
        }
      >
        ~o~
      </motion.span>
    </div>
  );
}

function Photo({
  dev,
  hovered,
  active3d,
  x,
  y,
}: {
  dev: Developer;
  hovered: boolean;
  active3d: boolean;
  x: MotionValue<number>;
  y: MotionValue<number>;
}) {
  const house = dev.house
    ? dev.house[0].toUpperCase() + dev.house.slice(1)
    : null;
  return (
    <div className="px-3 pt-3">
      <div className="relative aspect-square overflow-hidden rounded-lg bg-[#0d1018] ring-1 ring-white/10">
        <motion.div
          className="absolute inset-0"
          style={active3d ? { x, y } : undefined}
          initial={false}
          animate={{ scale: hovered ? 1.07 : 1 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <Avatar dev={dev} />
        </motion.div>

        {/* scan beam on hover */}
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 h-16"
          style={{
            background:
              "linear-gradient(180deg, transparent, color-mix(in srgb, var(--dev-top) 35%, transparent), transparent)",
          }}
          initial={false}
          animate={
            hovered
              ? { top: ["-25%", "110%"], opacity: [0, 1, 1, 0] }
              : { opacity: 0 }
          }
          transition={
            hovered
              ? { duration: 1.5, repeat: Infinity, ease: "linear" }
              : { duration: 0.2 }
          }
        />

        <Brackets active={hovered} />

        {house && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded bg-black/55 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
            <span
              className="block h-1.5 w-1.5 rounded-full"
              style={{ background: "var(--dev-top)" }}
            />
            {house}
          </span>
        )}
      </div>
    </div>
  );
}

function Brackets({ active }: { active: boolean }) {
  const spots = [
    "left-2 top-2 border-l border-t",
    "right-2 top-2 border-r border-t",
    "bottom-2 left-2 border-b border-l",
    "bottom-2 right-2 border-b border-r",
  ];
  return (
    <>
      {spots.map((cls) => (
        <motion.span
          key={cls}
          aria-hidden
          className={`pointer-events-none absolute h-4 w-4 ${cls}`}
          style={{ borderColor: "var(--dev-top)" }}
          initial={false}
          animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.85 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        />
      ))}
    </>
  );
}

function Avatar({ dev }: { dev: Developer }) {
  const [failed, setFailed] = useState(false);

  if (!dev.photo || failed) {
    return (
      <div
        className="relative flex h-full w-full items-center justify-center"
        style={{
          background:
            "radial-gradient(circle at 30% 20%, color-mix(in srgb, var(--dev-mid) 35%, #0b0d14), #0b0d14 70%)",
        }}
      >
        <span className="font-mono text-6xl font-bold tracking-tighter text-white/80">
          {initials(dev.name)}
        </span>
        <span
          aria-hidden
          className="absolute bottom-4 right-5 font-mono text-xs text-white/20"
        >
          {"</>"}
        </span>
      </div>
    );
  }

  return (
    <Image
      src={dev.photo}
      alt={`Portrait of ${dev.name}`}
      fill
      sizes="(min-width: 1280px) 380px, (min-width: 640px) 46vw, 92vw"
      unoptimized={dev.photo.startsWith("http")}
      className="object-cover object-center"
      onError={() => setFailed(true)}
    />
  );
}

/* Branch and year as a little syntax-highlighted object */

const K = ({ children }: { children: ReactNode }) => (
  <span style={{ color: "var(--dev-top)" }}>{children}</span>
);
const P = ({ children }: { children: ReactNode }) => (
  <span className="text-slate-600">{children}</span>
);
const S = ({ children }: { children: ReactNode }) => (
  <span className="text-slate-100">
    <span className="text-slate-600">&quot;</span>
    {children}
    <span className="text-slate-600">&quot;</span>
  </span>
);

function CodeBlock({ dev }: { dev: Developer }) {
  const house = dev.house
    ? dev.house[0].toUpperCase() + dev.house.slice(1)
    : null;
  const rows: { indent: boolean; node: ReactNode }[] = [
    {
      indent: false,
      node: (
        <>
          <K>const</K> wizard <P>= {"{"}</P>
        </>
      ),
    },
    {
      indent: true,
      node: (
        <>
          <span className="text-slate-400">branch</span>
          <P>:</P> <S>{dev.branch}</S>
          <P>,</P>
        </>
      ),
    },
    {
      indent: true,
      node: (
        <>
          <span className="text-slate-400">year</span>
          <P>:</P> <S>{dev.year}</S>
          <P>,</P>
        </>
      ),
    },
  ];
  if (house) {
    rows.push({
      indent: true,
      node: (
        <>
          <span className="text-slate-400">house</span>
          <P>:</P> <S>{house}</S>
          <P>,</P>
        </>
      ),
    });
  }
  rows.push({ indent: false, node: <P>{"};"}</P> });

  return (
    <div
      className="mt-2.5 overflow-hidden rounded-lg border border-white/[0.06] bg-black/30 py-1.5 font-mono text-[11px] leading-[1.15rem] text-slate-300"
      role="group"
      aria-label={`Branch ${dev.branch}, ${dev.year}`}
    >
      {rows.map((row, i) => (
        <div key={i} className="flex">
          <span
            aria-hidden
            className="w-7 shrink-0 select-none pr-2.5 text-right text-slate-700"
          >
            {i + 1}
          </span>
          <span className={row.indent ? "pl-3" : ""}>{row.node}</span>
        </div>
      ))}
    </div>
  );
}

function SocialLink({
  social,
  name,
  focusable,
}: {
  social: DeveloperSocial;
  name: string;
  focusable: boolean;
}) {
  const { Icon, label } = SOCIAL_META[social.kind];
  const isMail = social.kind === "email";
  const href =
    isMail && !social.href.startsWith("mailto:")
      ? `mailto:${social.href}`
      : social.href;

  return (
    <motion.li variants={SOCIAL_ITEM} className="group relative">
      <motion.a
        href={href}
        target={isMail ? undefined : "_blank"}
        rel={isMail ? undefined : "noopener noreferrer"}
        aria-label={`${name} on ${label}`}
        tabIndex={focusable ? 0 : -1}
        whileHover={{ y: -2, scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: "spring", stiffness: 400, damping: 18 }}
        className={`flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-slate-400 transition-colors hover:border-[color:var(--dev-mid)] hover:text-[color:var(--dev-top)] ${FOCUS}`}
      >
        <Icon className="h-3.5 w-3.5" aria-hidden />
      </motion.a>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-200 opacity-0 transition-all duration-200 group-hover:-translate-y-1 group-hover:opacity-100"
      >
        {label}
      </span>
    </motion.li>
  );
}
