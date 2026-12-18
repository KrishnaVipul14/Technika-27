"use client";

import type { CSSProperties, PointerEvent } from "react";
import { Link2, Mail } from "lucide-react";
import { Github, Instagram } from "./brand-icons";
import { motion, useReducedMotion } from "motion/react";
import type { HelperContributor, SocialKind } from "@/lib/developers";
import type { SocialIcon } from "./brand-icons";
import { getLogoPalette } from "@/components/dynamic-loading/house-palette";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const ICON_BY_KIND: Partial<Record<SocialKind, SocialIcon>> = {
  github: Github,
  instagram: Instagram,
};

function trackSpot(e: PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--hx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--hy", `${e.clientY - r.top}px`);
}

export function HelperCard({
  helper,
  index,
}: {
  helper: HelperContributor;
  index: number;
}) {
  const reduced = useReducedMotion() ?? false;
  const houseLabel = helper.house
    ? helper.house[0].toUpperCase() + helper.house.slice(1)
    : null;
  const houseVars = helper.house
    ? {
        "--dev-top": getLogoPalette(helper.house).top,
        "--dev-mid": getLogoPalette(helper.house).mid,
        "--dev-bot": getLogoPalette(helper.house).bottom,
      }
    : undefined;

  return (
    <motion.article
      initial={reduced ? false : { opacity: 0, y: 14, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.5,
        delay: Math.min(index * 0.09, 0.27),
        ease: EASE,
      }}
      whileHover={reduced ? undefined : { y: -2 }}
      onPointerMove={trackSpot}
      onPointerEnter={trackSpot}
      className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#080a12]/80 px-4 py-3.5 transition-colors duration-300 hover:border-white/[0.18]"
      style={
        {
          "--hx": "50%",
          "--hy": "50%",
          ...houseVars,
        } as CSSProperties
      }
    >
      {/* Subtle hover cursor wash using active house tint */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            "radial-gradient(12rem circle at var(--hx) var(--hy), color-mix(in srgb, var(--dev-top) 9%, transparent), transparent 70%)",
        }}
      />

      {/* Thin top hairline on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-70"
        style={{
          background:
            "linear-gradient(90deg, transparent, var(--dev-top), transparent)",
        }}
      />

      <div className="relative flex flex-col gap-2.5">
        {/* Top meta line: index, branch, year */}
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
          <span className="inline-flex items-center gap-1.5 text-slate-500">
            <span
              className="h-1.5 w-1.5 rounded-full opacity-75 transition-transform duration-300 group-hover:scale-125"
              style={{ background: "var(--dev-top)" }}
            />
            0{index + 1} · {helper.year}
          </span>

          <div className="flex items-center gap-1.5">
            {houseLabel && (
              <span className="inline-flex items-center gap-1 rounded border border-white/[0.07] bg-white/[0.02] px-1.5 py-0.5 text-[9.5px] text-slate-300">
                <span
                  className="block h-1.5 w-1.5 rounded-full"
                  style={{ background: "var(--dev-top)" }}
                />
                {houseLabel}
              </span>
            )}
            {helper.rollNo && (
              <span className="rounded border border-white/[0.07] bg-white/[0.02] px-1.5 py-0.5 text-[9.5px] text-slate-400">
                {helper.rollNo}
              </span>
            )}
            <span
              className="rounded border px-1.5 py-0.5 text-[9.5px]"
              style={{
                borderColor:
                  "color-mix(in srgb, var(--dev-mid) 25%, transparent)",
                color: "var(--dev-top)",
                background:
                  "color-mix(in srgb, var(--dev-mid) 6%, transparent)",
              }}
            >
              {helper.branch}
            </span>
          </div>
        </div>

        {/* Name */}
        <h3 className="font-mono text-[15px] font-medium tracking-tight text-slate-100 transition-colors duration-200 group-hover:text-white">
          {helper.name}
        </h3>

        {/* Bottom row: email + optional socials */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
          <a
            href={`mailto:${helper.email}`}
            className="inline-flex min-w-0 items-center gap-1.5 font-mono text-[11px] text-slate-400 transition-colors hover:text-slate-100"
          >
            <Mail
              size={12}
              className="shrink-0 opacity-70"
              style={{ color: "var(--dev-top)" }}
            />
            <span className="truncate">{helper.email}</span>
          </a>

          {helper.socials && helper.socials.length > 0 && (
            <ul
              className="flex shrink-0 items-center gap-1.5"
              aria-label={`${helper.name} social links`}
            >
              {helper.socials.map((s) => {
                const Icon = ICON_BY_KIND[s.kind] ?? Link2;
                return (
                  <li key={s.kind + s.href}>
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${helper.name} on ${s.kind}`}
                      className="flex h-6 w-6 items-center justify-center rounded-md border border-white/[0.08] bg-white/[0.02] text-slate-400 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:text-slate-100"
                    >
                      <Icon size={12} aria-hidden />
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </motion.article>
  );
}
