"use client";

import Link from "next/link";
import { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Crown, Sparkles, Users } from "lucide-react";
import { coreSections, type CoreMember, type CoreSection } from "@/lib/core-team";
import CoreCard from "./CoreCard";
import CoreBackground from "./CoreBackground";
import { LetterReveal } from "./LetterReveal";

const HERO_EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Hero timeline (seconds). Change a number to move that step earlier/later.
 *   masthead → badge → title letters → paragraph → stat pills → filter bar → chips
 */
const T = {
  badge: 0.12,
  title: 0.3, // 17 letters × 0.035s ≈ 0.6s, so the title is fully in by ~1.65s
  paragraph: 0.95,
  stats: 1.15,
  filter: 1.35,
  chips: 1.5,
};

const totalMembers = coreSections.reduce(
  (sum, section) => sum + section.members.length,
  0,
);

type TeamRow = {
  members: { member: CoreMember; index: number }[];
  cols: 3 | 4;
};

/** Laptop-view row grouping per team; `< lg` stays a continuous 2-col flex flow. */
function getTeamRows(section: CoreSection): TeamRow[] {
  const indexed = section.members.map((member, index) => ({ member, index }));

  if (section.id === "drafting" && indexed.length === 7) {
    return [
      { members: indexed.slice(0, 3), cols: 3 },
      { members: indexed.slice(3), cols: 4 },
    ];
  }

  if (indexed.length === 4) {
    return [{ members: indexed, cols: 4 }];
  }

  const heads = indexed.filter((item) => item.member.subtitle === "HEAD");
  const coHeads = indexed.filter((item) => item.member.subtitle === "CO-HEAD");
  if (
    heads.length === 2 &&
    heads.length + coHeads.length === indexed.length &&
    (coHeads.length === 3 || coHeads.length === 4)
  ) {
    return [
      { members: heads, cols: 3 },
      { members: coHeads, cols: coHeads.length === 4 ? 4 : 3 },
    ];
  }

  return [{ members: indexed, cols: 3 }];
}

export function CoreShowcase() {
  const [selectedSectionId, setSelectedSectionId] = useState<string>("all");

  const visibleSections =
    selectedSectionId === "all"
      ? coreSections
      : coreSections.filter((section) => section.id === selectedSectionId);

  // Chips: reveal on mount only. (transition-[colors…] instead of transition-all,
  // so CSS transitions don't fight motion's transform / opacity animation.)
  const chipBase =
    "font-orbiter shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-[color,background-color,border-color,box-shadow] duration-200 sm:text-[13px]";
  const chipActive = "border-brand bg-brand text-brand-on shadow-glow-brand";
  const chipIdle =
    "border-white/10 bg-white/[0.02] text-zinc-400 hover:border-brand-border hover:text-zinc-100";

  return (
    // reducedMotion="user": people who turn animations off in their OS get fades only, no movement
    <MotionConfig reducedMotion="user">
      <main className="relative isolate min-h-screen overflow-hidden bg-[#080808] px-4 pb-24 pt-28 text-zinc-100 sm:px-6 lg:px-10 lg:pt-32">
        <CoreBackground />

        <div className="relative z-10 mx-auto max-w-6xl">
          {/* Hero Section */}
          <header className="py-12 text-center sm:py-16">
            {/* 1 · badge drops in */}
            <motion.span
              initial={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.7, ease: HERO_EASE, delay: T.badge }}
              className="font-legendary inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-soft/60 px-4 py-1 text-[11px] font-normal uppercase tracking-[0.22em] text-fg-brand"
            >
              <Sparkles size={13} />
              BIT Patna · Organising Council
            </motion.span>

            {/* 2 · title, letter by letter (from="top" makes the letters drop in instead) */}
            <h1
              aria-label="The Core Committee"
              className="mt-5 font-serif text-[2.65rem] font-normal leading-[1.05] tracking-tight text-zinc-100 sm:text-[4rem] lg:text-[4.65rem]"
            >
              <LetterReveal
                delay={T.title}
                from="bottom"
                segments={[
                  { text: "The Core " },
                  {
                    text: "Committee",
                    className: "font-legendary not-italic tracking-[0.03em] text-fg-brand",
                  },
                ]}
              />
            </h1>

            {/* 3 · paragraph blurs in */}
            <motion.p
              initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{
                duration: 0.85,
                ease: HERO_EASE,
                delay: T.paragraph,
              }}
              className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-zinc-400 sm:text-[17px]"
            >
              Meet the heads and co-heads orchestrating Technika &apos;27 — from
              engineering arenas and visual craft to hospitality and execution.
            </motion.p>

            {/* 4 · stat pills pop in, one after the other */}
            <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-3 sm:gap-5">
              <motion.span
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.6, ease: HERO_EASE, delay: T.stats }}
                className="font-orbiter inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-1.5 text-[13px] text-zinc-300"
              >
                <Users size={14} className="text-fg-brand" />
                <span>{totalMembers} Council Leaders</span>
              </motion.span>
              <motion.span
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.6,
                  ease: HERO_EASE,
                  delay: T.stats + 0.1,
                }}
                className="font-orbiter inline-flex items-center gap-2 rounded-full border border-brand-border bg-brand-soft/45 px-4 py-1.5 text-[13px] text-fg-brand"
              >
                <Sparkles size={14} />
                <span>{coreSections.length} Core Wings</span>
              </motion.span>
            </div>
          </header>

          {/* Responsive Team Filter Bar – slides up, then its chips cascade in */}
          <motion.div
            initial={{ opacity: 0, y: 26, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.8, ease: HERO_EASE, delay: T.filter }}
            className="mb-10 rounded-2xl border border-white/10 bg-white/[0.02] p-2.5 backdrop-blur-xl sm:mb-12 sm:p-4"
          >
            <div
              className="flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible sm:pb-0"
              role="group"
              aria-label="Filter core teams"
            >
              <motion.button
                type="button"
                onClick={() => setSelectedSectionId("all")}
                aria-pressed={selectedSectionId === "all"}
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease: HERO_EASE, delay: T.chips }}
                whileTap={{ scale: 0.96 }}
                className={`${chipBase} ${selectedSectionId === "all" ? chipActive : chipIdle}`}
              >
                All Teams ({coreSections.length})
              </motion.button>

              {coreSections.map((section, i) => {
                const active = selectedSectionId === section.id;
                return (
                  <motion.button
                    key={section.id}
                    type="button"
                    onClick={() => setSelectedSectionId(section.id)}
                    aria-pressed={active}
                    initial={{ opacity: 0, y: 10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.5,
                      ease: HERO_EASE,
                      delay: T.chips + (i + 1) * 0.06,
                    }}
                    whileTap={{ scale: 0.96 }}
                    className={`${chipBase} ${active ? chipActive : chipIdle}`}
                  >
                    {section.title.replace(/\s+Team$/i, "")}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>

          {/* Core Sections */}
          <div className="flex flex-col gap-16 sm:gap-20">
            {visibleSections.map((section, sectionIdx) => {
              const globalIndex = coreSections.findIndex(
                (s) => s.id === section.id,
              );
              const sectionNumber = String(
                (globalIndex >= 0 ? globalIndex : sectionIdx) + 1,
              ).padStart(2, "0");

              return (
                <section
                  key={section.id}
                  id={`team-${section.id}`}
                  aria-labelledby={`heading-${section.id}`}
                  className="scroll-mt-28"
                >
                  {/* Centered Editorial Section Heading */}
                  <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
                    <span className="font-legendary text-[11px] font-normal uppercase tracking-[0.22em] text-fg-brand sm:text-xs">
                      Wing {sectionNumber} · {section.members.length}{" "}
                      {section.members.length === 1 ? "Member" : "Members"}
                    </span>
                    <h2
                      id={`heading-${section.id}`}
                      className="mt-1.5 font-serif text-[1.65rem] font-harryp tracking-tight text-zinc-100 sm:text-[2.35rem]"
                    >
                      {section.title}
                    </h2>
                    <div className="mt-3.5 h-px w-34 bg-gradient-to-r from-transparent via-brand to-transparent opacity-70" />
                  </div>

                  {/* Centered Responsive Flex Rows: odd remaining cards sit equally divided in the middle */}
                  {(() => {
                    const rows = getTeamRows(section);
                    if (rows.length === 1) {
                      const [{ members, cols }] = rows;
                      return (
                        <div className="flex flex-wrap justify-center gap-4 sm:gap-6 lg:gap-7">
                          {members.map(({ member, index }) => (
                            <CoreCard
                              key={`${section.id}-${member.title || index}`}
                              member={member}
                              index={index}
                              columns={cols}
                            />
                          ))}
                        </div>
                      );
                    }
                    return (
                      <div className="flex flex-wrap justify-center gap-4 sm:gap-6 lg:flex-col lg:gap-7">
                        {rows.map((row, rowIdx) => (
                          <div
                            key={`${section.id}-row-${rowIdx}`}
                            className="contents lg:flex lg:flex-wrap lg:justify-center lg:gap-7"
                          >
                            {row.members.map(({ member, index }) => (
                              <CoreCard
                                key={`${section.id}-${member.title || index}`}
                                member={member}
                                index={index}
                                columns={row.cols}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </section>
              );
            })}
          </div>

          {/* Bottom Portal Callout */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: HERO_EASE }}
            className="mt-20 flex flex-col items-center justify-between gap-5 rounded-3xl border border-brand-border bg-gradient-to-r from-white/[0.02] via-brand-soft/45 to-white/[0.02] p-6 text-center sm:flex-row sm:p-8 sm:text-left"
          >
            <div>
              <span className="font-legendary block text-[11px] font-normal uppercase tracking-[0.22em] text-fg-brand">
                BEHIND EVERY SPELL
              </span>
              <h2 className="font-legendary mt-1 text-[1.6rem] font-normal text-zinc-100 sm:text-[2rem]">
                Explore the Developers &amp; Alumni Network
              </h2>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/devs"
                className="font-orbiter inline-flex items-center gap-2 rounded-xl border border-brand-border bg-brand-soft px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wider text-fg-brand transition-all hover:border-brand"
              >
                <span>Web Crew</span>
                <ArrowUpRight size={14} />
              </Link>
              <Link
                href="/alumni"
                className="font-orbiter inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-[13px] font-semibold uppercase tracking-wider text-brand-on shadow-glow-brand transition-colors hover:bg-brand-hover"
              >
                <span>Hall of Legacies</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </motion.section>
        </div>
      </main>
    </MotionConfig>
  );
}
