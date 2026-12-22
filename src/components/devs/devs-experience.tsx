"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { useHouse } from "@/components/house-provider";
import { getLogoPalette } from "@/components/dynamic-loading/house-palette";
import { developers, helpers } from "@/lib/developers";
import { DevBackdrop } from "./dev-backdrop";
import { DevPillar } from "./dev-pillar";
import { HelperCard } from "./helper-card";
import {
  BlinkCursor,
  gradientAt,
  paletteToRgb,
  rgbCss,
  useTyped,
} from "./utils";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function DevsExperience() {
  const { house } = useHouse();
  const reduced = useReducedMotion() ?? false;
  const palette = getLogoPalette(house);

  const rgb = paletteToRgb(palette);
  const headline = "Meet the Developers";
  const total = headline.length;
  const colorAt = (i: number) =>
    rgbCss(gradientAt(rgb, total > 1 ? i / (total - 1) : 0));

  // Everything below reads the house colours from these variables, so a house switch recolours the page.
  const vars = {
    "--dev-top": palette.top,
    "--dev-mid": palette.mid,
    "--dev-bot": palette.bottom,
  } as CSSProperties;

  return (
    <div
      className="relative min-h-[100svh] overflow-x-clip bg-[#05060b] text-slate-200"
      style={vars}
    >
      <DevBackdrop />

      <div className="relative z-10">
        {/* Hero */}
        <header className="flex min-h-[100svh] flex-col items-center justify-center gap-5 px-5 pt-20 pb-10 text-center">
          <motion.p
            className="font-mono text-[11px] tracking-[0.18em] uppercase opacity-80"
            style={{ color: "var(--dev-top)" }}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 0.8, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            {"// technika '27 · web team"}
          </motion.p>
          <h1
            className="font-legendary text-[clamp(2.3rem,7vw,4.75rem)] font-normal leading-[1.08] tracking-[0.04em]"
            aria-label={headline}
            style={{ textShadow: "0 2px 18px rgba(5, 6, 11, 0.85)" }}
          >
            <SplitText
              text={headline}
              delay={0.06}
              colorAt={colorAt}
              reduced={reduced}
            />
          </h1>
          <motion.p
            className="max-w-md text-sm leading-relaxed text-slate-400 sm:text-base"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.5, ease: EASE }}
          >
            The {developers.length} wizards who conjured this site. Scroll to
            turn the pillar and meet them one at a time.
          </motion.p>
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5, ease: EASE }}
          >
            <Terminal reduced={reduced} />
          </motion.div>
          <ScrollCue reduced={reduced} />
        </header>

        <DevPillar devs={developers} house={house} />

        <div className="mx-auto w-full max-w-6xl px-5 pt-16 pb-16 sm:px-8">
          {/* Quiet compact cards for first-year contributors */}
          <section id="helpers" aria-labelledby="helpers-heading">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="mb-5 flex flex-col gap-1 border-t border-white/[0.07] pt-8 sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <p
                  className="font-mono text-[10.5px] tracking-[0.12em] uppercase opacity-80"
                  style={{ color: "var(--dev-top)" }}
                >
                  {"// helpers · batch '26"}
                </p>
                <h2
                  id="helpers-heading"
                  className="font-legendary mt-1 text-xl font-normal tracking-[0.04em] text-slate-200 sm:text-2xl"
                >
                  The Helpers
                </h2>
              </div>
              <p className="font-mono text-[11px] text-slate-500">
                First-year contributors who helped bring the site to life.
              </p>
            </motion.div>

            <div className="grid max-w-3xl grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
              {helpers.map((helper, index) => (
                <HelperCard key={helper.slug} helper={helper} index={index} />
              ))}
            </div>
          </section>

          {/* Join us */}
          <motion.section
            aria-labelledby="join-heading"
            className="relative mx-auto mt-16 max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.025] px-6 py-10 text-center sm:mt-20 sm:px-10"
            initial={reduced ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5, ease: EASE }}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 60% 80% at 50% 0%, color-mix(in srgb, var(--dev-mid) 14%, transparent), transparent 70%)",
              }}
            />
            <p
              className="relative font-mono text-[10.5px] tracking-[0.14em] uppercase opacity-80"
              style={{ color: "var(--dev-top)" }}
            >
              {"// join us"}
            </p>
            <h2
              id="join-heading"
              className="font-legendary relative mt-2 text-2xl font-normal tracking-[0.04em] text-slate-100 sm:text-3xl"
            >
              Want to cast the next spell?
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-400">
              Found a bug, have an idea, or want to help build the next
              Technika? Send an owl to the team.
            </p>
            <div className="relative mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/contact"
                className={`rounded-full px-5 py-2.5 font-mono text-xs font-semibold text-[#05060b] transition hover:brightness-110 ${CTA_FOCUS}`}
                style={{
                  background:
                    "linear-gradient(90deg, var(--dev-top), var(--dev-mid), var(--dev-bot))",
                }}
              >
                Contact us
              </Link>
              <Link
                href="/core"
                className={`rounded-full border border-white/15 px-5 py-2.5 font-mono text-xs text-slate-200 transition hover:border-[color:var(--dev-mid)] hover:text-white ${CTA_FOCUS}`}
              >
                Meet the core team
              </Link>
            </div>
          </motion.section>
        </div>
      </div>
    </div>
  );
}

const CTA_FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--dev-top)]";

/** "Scroll down" hint that jumps to the pillar. */
function ScrollCue({ reduced }: { reduced: boolean }) {
  return (
    <motion.a
      href="#pillar"
      className={`mt-6 flex flex-col items-center gap-2 rounded-full p-2 font-mono text-[10.5px] tracking-[0.16em] text-slate-400 uppercase transition-colors hover:text-slate-200 ${CTA_FOCUS}`}
      initial={reduced ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.2, duration: 0.6 }}
    >
      Scroll down
      <span
        aria-hidden
        className="flex h-9 w-5 justify-center rounded-full border border-white/25 pt-1.5"
      >
        <motion.span
          className="block h-1.5 w-1 rounded-full"
          style={{ background: "var(--dev-top)" }}
          animate={
            reduced ? undefined : { y: [0, 12, 0], opacity: [1, 0.2, 1] }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
        />
      </span>
    </motion.a>
  );
}

/** Letters rise cleanly one after another. Colours sweep across the headline. */
function SplitText({
  text,
  delay,
  colorAt,
  reduced,
}: {
  text: string;
  delay: number;
  colorAt: (i: number) => string;
  reduced: boolean;
}) {
  // Words stay whole but may wrap, so long headlines fit narrow phones.
  const words = text.split(" ").map((word, w, all) => ({
    word,
    start: all.slice(0, w).reduce((n, prev) => n + prev.length + 1, 0),
  }));
  return (
    <span aria-hidden>
      {words.map(({ word, start }, w) => (
        <span key={`${word}-${start}`}>
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((ch, j) => (
              <Letter
                key={`${ch}-${j}`}
                ch={ch}
                i={start + j}
                delay={delay}
                colorAt={colorAt}
                reduced={reduced}
              />
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

function Letter({
  ch,
  i,
  delay,
  colorAt,
  reduced,
}: {
  ch: string;
  i: number;
  delay: number;
  colorAt: (i: number) => string;
  reduced: boolean;
}) {
  return (
    <span className="inline-block overflow-hidden px-[0.015em] pb-[0.08em] align-bottom">
      <motion.span
        className="inline-block"
        style={{ color: colorAt(i) }}
        initial={reduced ? false : { y: "110%", opacity: 0, rotate: 4 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{
          type: "spring",
          stiffness: 170,
          damping: 20,
          delay: delay + i * 0.025,
        }}
      >
        {ch}
      </motion.span>
    </span>
  );
}

/** A compact terminal window that types the command summoning the team. */
function Terminal({ reduced }: { reduced: boolean }) {
  const cmd = "npm run conjure --team";
  const cps = 24;
  const startAt = 0.55;
  const typed = useTyped(cmd, { play: true, delay: startAt, cps });

  return (
    <div className="w-full max-w-[310px] overflow-hidden rounded-xl border border-white/10 bg-[#06070d]/88 text-left font-mono text-[11px] shadow-2xl">
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-1.5 text-[10px] text-slate-500">
        <span className="flex gap-1.5" aria-hidden>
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
        <span>wizard@hogwarts:~/web</span>
      </div>
      <div className="space-y-1 px-3 py-2 text-slate-300">
        <p>
          <span style={{ color: "var(--dev-mid)" }}>$</span>{" "}
          <motion.span>{typed}</motion.span>
          <BlinkCursor className="text-[color:var(--dev-top)]" />
        </p>
        <motion.p
          className="text-slate-400"
          initial={reduced ? false : { opacity: 0, x: -6 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{
            delay: startAt + cmd.length / cps + 0.2,
            duration: 0.4,
          }}
        >
          <span style={{ color: "var(--dev-top)" }}>✔</span> {developers.length}{" "}
          developers summoned
        </motion.p>
      </div>
    </div>
  );
}
