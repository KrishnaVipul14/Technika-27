"use client";

/**
 * MerchBackdrop — a fixed, full-viewport night scene for the merch page.
 *
 *  A snowy night above a castle, lit by floating candles. Everything that is
 *  tinted reads the house colour from the `--brand` CSS variable, so it follows
 *  whichever house theme is active (and re-tints live if the theme changes).
 *
 *  Performance notes
 *  - Static scenery (stars, moon, castle, trees) is plain DOM/SVG moved with
 *    transform-only motion values: no repaints, no per-frame React renders.
 *  - One small <canvas> draws only the moving bits (snow, sparks, candles)
 *    using pre-rendered sprites. No blur filters, no shadowBlur.
 *  - The loop is dt-based, caps DPR at 1.5, uses fewer particles on touch
 *    devices, drops particles automatically if frames get slow, and stops
 *    entirely while a modal/drawer is open or the tab is hidden.
 *  - Pages that put `backdrop-filter` over this layer will repaint it every
 *    frame — keep overlays solid/translucent instead of blurred.
 */

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import {
  m,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";

/* -------------------------------------------------------------------------- */
/*  Tunables                                                                  */
/* -------------------------------------------------------------------------- */

const SCROLL_RANGE = 1800; // px of page scroll over which the scene "arrives"
const EXT = 160; // px that bottom-anchored layers extend below the viewport
const FALLBACK_BRAND: RGB = [214, 164, 74];
const BRAND = "var(--brand, #d6a44a)";
const mix = (pct: number, base = "transparent") =>
  `color-mix(in srgb, ${BRAND} ${pct}%, ${base})`;

type RGB = [number, number, number];

/* -------------------------------------------------------------------------- */
/*  Deterministic helpers (same output on server and client)                  */
/* -------------------------------------------------------------------------- */

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function starField(seed: number, count: number): string {
  const r = rng(seed);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const x = (r() * 100).toFixed(1);
    const y = (r() * 76).toFixed(1);
    const size = (0.7 + r() * 1.2).toFixed(1);
    const a = (0.4 + r() * 0.6).toFixed(2);
    const col =
      i % 6 === 0
        ? `color-mix(in srgb, ${BRAND} 55%, rgba(255,246,226,${a}))`
        : `rgba(255,246,226,${a})`;
    out.push(
      `radial-gradient(${size}px ${size}px at ${x}% ${y}%, ${col}, transparent)`,
    );
  }
  return out.join(",");
}

const STARS_A = starField(11, 46);
const STARS_B = starField(29, 34);

/* ---- Castle silhouette (viewBox 1600 x 640, ground at y = 616) ----------- */

const G = 616;
const R = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}h${w}v${h}h${-w}Z`;
const roof = (x: number, y: number, w: number, h: number, over = 6) =>
  `M${x - over} ${y}L${x + w / 2} ${y - h}L${x + w + over} ${y}Z`;
const tower = (x: number, top: number, w: number, rh: number) =>
  R(x, top, w, G - top) + roof(x, top, w, rh);
const battlements = (x0: number, x1: number, y: number) => {
  let s = "";
  for (let x = x0; x < x1; x += 18) s += R(x, y - 9, 9, 9);
  return s;
};

const CASTLE_D = [
  // curtain wall + crenellations
  R(430, 520, 740, G - 520),
  battlements(430, 1170, 520),
  // great hall with a steep roof
  R(570, 470, 290, G - 470),
  "M556 470L715 392L874 470Z",
  // main keep, the tallest point
  tower(762, 310, 92, 126),
  // slender towers
  tower(660, 350, 54, 92),
  tower(904, 372, 62, 96),
  tower(468, 436, 70, 86),
  tower(1050, 424, 78, 92),
  tower(1124, 480, 44, 60),
  // corner turrets
  tower(540, 452, 22, 44),
  tower(998, 440, 24, 50),
  tower(600, 408, 24, 48),
  // viaduct to the left
  R(0, 560, 432, 12),
  ...[30, 126, 222, 318].map((x) => R(x, 572, 22, G - 572)),
  // low wall + tower to the right
  R(1170, 556, 270, G - 556),
  battlements(1170, 1440, 556),
  tower(1330, 500, 50, 60),
  // ground
  `M0 596Q400 576 800 594T1600 590V640H0Z`,
].join("");

const RIDGE_D =
  "M0 430L90 398L180 436L300 360L410 430L520 380L640 440L760 350L870 430L980 372L1100 440L1220 366L1330 428L1440 384L1520 420L1600 392V640H0Z";

/** Lit windows: [x, y]. Grouped into 4 flicker groups by index. */
const WINDOWS: ReadonlyArray<readonly [number, number]> = [
  [786, 332],
  [818, 332],
  [802, 372],
  [786, 412],
  [820, 412],
  [596, 500],
  [636, 500],
  [686, 500],
  [736, 500],
  [790, 500],
  [610, 546],
  [660, 546],
  [720, 546],
  [676, 384],
  [928, 404],
  [487, 470],
  [1074, 456],
  [474, 544],
  [524, 544],
  [1010, 544],
  [1100, 544],
];

/** Pine trees along the bottom, low in the middle so the castle stays clear. */
function buildTrees(): string {
  const r = rng(7);
  const base = 300;
  const tri = (x: number, y: number, w: number, h: number) =>
    `M${(x - w / 2).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y - h).toFixed(1)}L${(x + w / 2).toFixed(1)} ${y.toFixed(1)}Z`;
  let d = "";
  for (let x = -20; x < 1620; x += 24 + r() * 26) {
    const edge = Math.abs(x - 800) / 800;
    const h = (70 + r() * 90) * (0.38 + 0.95 * edge);
    const w = 22 + h * 0.24;
    d +=
      tri(x, base, w, h * 0.5) +
      tri(x, base - h * 0.26, w * 0.8, h * 0.5) +
      tri(x, base - h * 0.52, w * 0.58, h * 0.48);
  }
  return d + `M0 ${base - 8}H1600V${base + 40}H0Z`;
}
const TREES_D = buildTrees();

/* -------------------------------------------------------------------------- */
/*  Canvas helpers                                                            */
/* -------------------------------------------------------------------------- */

function parseColor(
  raw: string,
  ctx: CanvasRenderingContext2D | null,
): RGB | null {
  const v = raw.trim();
  if (!v || !ctx) return null;
  const triplet = v.match(/^(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})$/);
  const css = triplet ? `rgb(${triplet[1]} ${triplet[2]} ${triplet[3]})` : v;
  const sentinel = "#010203";
  ctx.fillStyle = sentinel;
  ctx.fillStyle = css;
  if (ctx.fillStyle === sentinel) return null; // browser rejected the value
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const d = ctx.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}

function sprite(size: number, stops: ReadonlyArray<readonly [number, string]>) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2,
    );
    stops.forEach(([o, col]) => grad.addColorStop(o, col));
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return c;
}

function buildSprites([r, g, b]: RGB) {
  // glow = warm candlelight nudged towards the house colour
  const wr = Math.round(255 * 0.78 + r * 0.22);
  const wg = Math.round(190 * 0.78 + g * 0.22);
  const wb = Math.round(110 * 0.78 + b * 0.22);
  // spark = house colour, lifted towards white so it reads on dark
  const sr = Math.round(r + (255 - r) * 0.35);
  const sg = Math.round(g + (255 - g) * 0.35);
  const sb = Math.round(b + (255 - b) * 0.35);
  return {
    dot: sprite(32, [
      [0, "rgba(255,255,255,1)"],
      [0.35, "rgba(235,242,255,0.55)"],
      [1, "rgba(235,242,255,0)"],
    ]),
    spark: sprite(48, [
      [0, `rgba(${sr},${sg},${sb},1)`],
      [0.28, `rgba(${r},${g},${b},0.55)`],
      [1, `rgba(${r},${g},${b},0)`],
    ]),
    glow: sprite(128, [
      [0, `rgba(${wr},${wg},${wb},0.62)`],
      [0.35, `rgba(${wr},${wg},${wb},0.2)`],
      [1, `rgba(${wr},${wg},${wb},0)`],
    ]),
  };
}

interface Flake {
  x: number;
  y: number;
  z: number;
  vy: number;
  ph: number;
  sw: number;
  amp: number;
}
interface Spark {
  x: number;
  y: number;
  z: number;
  vy: number;
  ph: number;
  sz: number;
}
interface Candle {
  fx: number;
  fy: number;
  s: number;
  z: number;
  ph: number;
}

// Ordered so the first four are already well spread (used on phones).
const CANDLE_SLOTS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0.1, 0.15, 1.0, 0.55],
  [0.88, 0.1, 0.95, 0.5],
  [0.32, 0.07, 0.8, 0.35],
  [0.74, 0.25, 1.15, 0.8],
  [0.2, 0.3, 1.1, 0.7],
  [0.94, 0.3, 0.85, 0.45],
  [0.55, 0.05, 0.7, 0.3],
];

/* -------------------------------------------------------------------------- */
/*  Parallax layer                                                            */
/* -------------------------------------------------------------------------- */

interface LayerProps {
  depth: number;
  px: MotionValue<number>;
  py: MotionValue<number>;
  sp: MotionValue<number>;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

function Layer({
  depth,
  px,
  py,
  sp,
  className = "",
  style,
  children,
}: LayerProps) {
  const x = useTransform(px, (v) => v * -depth * 42);
  const y = useTransform(
    [py, sp],
    ([a, b]: number[]) => a * -depth * 22 - b * depth * 118,
  );
  return (
    <m.div
      className={`absolute ${className}`}
      style={{ ...style, x, y, willChange: "transform" }}
    >
      {children}
    </m.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                 */
/* -------------------------------------------------------------------------- */

export function MerchBackdrop({ frozen = false }: { frozen?: boolean }) {
  const reduced = !!useReducedMotion();
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frozenRef = useRef(frozen);
  const startRef = useRef<(() => void) | null>(null);

  // Pointer (-1..1), smoothed
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const px = useSpring(pointerX, { stiffness: 55, damping: 18, mass: 0.7 });
  const py = useSpring(pointerY, { stiffness: 55, damping: 18, mass: 0.7 });

  // Scroll progress (0..1), smoothed. Held still while a modal locks the page.
  const { scrollY } = useScroll();
  const scrollTarget = useMotionValue(0);
  const scrollSmooth = useSpring(scrollTarget, {
    stiffness: 80,
    damping: 26,
    mass: 0.8,
  });
  const sp = useTransform(scrollSmooth, (v) =>
    Math.min(1, Math.max(0, v / SCROLL_RANGE)),
  );

  useMotionValueEvent(scrollY, "change", (v) => {
    if (!reduced && !frozenRef.current) scrollTarget.set(v);
  });

  useEffect(() => {
    if (!reduced) scrollTarget.jump(scrollY.get());
  }, [reduced, scrollTarget, scrollY]);

  useEffect(() => {
    frozenRef.current = frozen;
    if (!frozen) startRef.current?.();
  }, [frozen]);

  // Cursor parallax (mouse / pen only; phones get scroll + idle drift)
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerX.set((e.clientX / window.innerWidth - 0.5) * 2);
      pointerY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced, pointerX, pointerY]);

  // Canvas: snow, sparks, floating candles
  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let quality = 1;
    let raf = 0;
    let moRaf = 0;
    let last = 0;
    let ema = 16;
    let frames = 0;
    let running = false;

    const probe = document.createElement("canvas");
    probe.width = probe.height = 1;
    const pctx = probe.getContext("2d", { willReadFrequently: true });

    let brand: RGB = FALLBACK_BRAND;
    let sprites = buildSprites(brand);
    let flakes: Flake[] = [];
    let sparks: Spark[] = [];
    let candles: Candle[] = [];

    const readBrand = () => {
      const next =
        parseColor(getComputedStyle(host).getPropertyValue("--brand"), pctx) ??
        FALLBACK_BRAND;
      if (next.join() !== brand.join()) {
        brand = next;
        sprites = buildSprites(brand);
      }
    };

    const seed = () => {
      const r = rng(42);
      const small = coarse || W < 700;
      flakes = Array.from({ length: small ? 38 : 72 }, () => {
        const z = 0.25 + r() * 0.75;
        return {
          x: r() * (W + 80) - 40,
          y: r() * H,
          z,
          vy: 14 + z * 34,
          ph: r() * 6.28,
          sw: 0.4 + r() * 0.8,
          amp: 6 + r() * 14,
        };
      });
      sparks = Array.from({ length: small ? 10 : 20 }, () => ({
        x: r() * W,
        y: H * (0.35 + r() * 0.65),
        z: 0.3 + r() * 0.7,
        vy: 8 + r() * 16,
        ph: r() * 6.28,
        sz: 10 + r() * 16,
      }));
      candles = CANDLE_SLOTS.slice(0, small ? 4 : 7).map(([fx, fy, s, z]) => ({
        fx,
        fy,
        s: s * (small ? 0.8 : 1),
        z,
        ph: r() * 6.28,
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      const ox = px.get() + Math.sin(t * 0.12) * 0.35;
      const oy = py.get() + Math.cos(t * 0.09) * 0.25;
      const scroll = sp.get();
      const nSpark = Math.ceil(sparks.length * quality);
      const nFlake = Math.ceil(flakes.length * quality);

      // additive layer: sparks + candle glow
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < nSpark; i++) {
        const s = sparks[i];
        const a =
          (0.22 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.3 + s.ph))) *
          (0.4 + s.z * 0.6);
        const x = s.x - ox * s.z * 30;
        const y = s.y - scroll * s.z * 60 - oy * s.z * 10;
        ctx.globalAlpha = a;
        ctx.drawImage(sprites.spark, x - s.sz / 2, y - s.sz / 2, s.sz, s.sz);
      }

      const pos = candles.map((c) => ({
        x: c.fx * W - ox * c.z * 34 + Math.sin(t * 0.45 + c.ph) * 5,
        y:
          c.fy * H -
          scroll * c.z * 50 -
          oy * c.z * 14 +
          Math.sin(t * 0.7 + c.ph * 1.7) * 7,
        fl: 0.84 + 0.16 * Math.sin(t * 9 + c.ph) * Math.sin(t * 2.3 + c.ph * 3),
      }));
      candles.forEach((c, i) => {
        const { x, y, fl } = pos[i];
        const gs = 150 * c.s * (0.92 + 0.08 * fl);
        ctx.globalAlpha = 0.85 * fl;
        ctx.drawImage(sprites.glow, x - gs / 2, y - gs / 2 - 8 * c.s, gs, gs);
      });

      // solid layer: wax, wick, flame
      ctx.globalCompositeOperation = "source-over";
      candles.forEach((c, i) => {
        const { x, y, fl } = pos[i];
        const s = c.s;
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = "rgb(238,226,200)";
        ctx.fillRect(x - 3.5 * s, y, 7 * s, 26 * s);
        ctx.fillStyle = "rgb(60,40,26)";
        ctx.fillRect(x - 0.5, y - 3 * s, 1, 3 * s);
        const tilt = Math.sin(t * 3 + c.ph) * 0.1;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = "rgb(255,196,110)";
        ctx.beginPath();
        ctx.ellipse(x, y - 9 * s, 2.7 * s * fl, 6.4 * s * fl, tilt, 0, 6.2832);
        ctx.fill();
        ctx.fillStyle = "rgb(255,244,214)";
        ctx.beginPath();
        ctx.ellipse(x, y - 7.4 * s, 1.2 * s, 3.2 * s * fl, tilt, 0, 6.2832);
        ctx.fill();
      });

      // snow
      for (let i = 0; i < nFlake; i++) {
        const f = flakes[i];
        const r = 1 + f.z * 2.4;
        const x = f.x - ox * f.z * 26;
        ctx.globalAlpha = 0.2 + 0.6 * f.z;
        ctx.drawImage(sprites.dot, x - r * 2, f.y - r * 2, r * 4, r * 4);
      }
      ctx.globalAlpha = 1;
    };

    const step = (dt: number, t: number) => {
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (Math.sin(t * f.sw + f.ph) * f.amp + 5 * f.z) * dt;
        if (f.y > H + 12) {
          f.y = -12;
          f.x = Math.random() * (W + 80) - 40;
        }
        if (f.x > W + 40) f.x = -40;
      }
      for (const s of sparks) {
        s.y -= s.vy * dt;
        s.x += Math.sin(t * 0.5 + s.ph) * 8 * dt;
        if (s.y < -20) {
          s.y = H + 10;
          s.x = Math.random() * W;
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (frozenRef.current) {
        running = false;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      ema = ema * 0.94 + dt * 1000 * 0.06;
      if (++frames > 120 && ema > 40 && quality > 0.4) {
        quality *= 0.6; // drop particles instead of dropping frames
        frames = 0;
        ema = 16;
      }
      step(dt, now / 1000);
      draw(now / 1000);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || reduced) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    startRef.current = start;

    const resize = () => {
      const nw = host.clientWidth;
      const nh = host.clientHeight;
      const ndpr = Math.min(window.devicePixelRatio || 1, 1.5);
      // ignore phone toolbar jitter (height wobbles, width does not)
      if (canvas.width && nw === W && Math.abs(nh - H) < 80 && ndpr === dpr)
        return;
      const widthChanged = nw !== W;
      W = nw;
      H = nh;
      dpr = ndpr;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (widthChanged || !flakes.length) seed();
      if (!running) draw(0);
    };

    readBrand();
    resize();
    start();

    const ro = new ResizeObserver(resize);
    ro.observe(host);

    // Re-tint live when the house theme changes (class / data-attr / style)
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(moRaf);
      moRaf = requestAnimationFrame(() => {
        readBrand();
        if (!running) draw(0);
      });
    });
    mo.observe(document.documentElement, { attributes: true });
    mo.observe(document.body, { attributes: true });

    return () => {
      startRef.current = null;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(moRaf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [reduced, px, py, sp]);

  const layerProps = { px, py, sp };
  const twinkle = (duration: number, delay: number) =>
    reduced
      ? undefined
      : {
          opacity: [0.5, 1, 0.5] as number[],
          transition: {
            duration,
            delay,
            repeat: Infinity,
            ease: "easeInOut" as const,
          },
        };

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 overflow-hidden"
      style={{
        height: "100lvh",
        minHeight: "100vh",
        backgroundColor: "#07050a",
        backgroundImage: `radial-gradient(130% 90% at 50% 0%, ${mix(16, "#0e0812")} 0%, #07050a 58%, #040307 100%)`,
      }}
    >
      {/* stars */}
      <Layer
        {...layerProps}
        depth={0.04}
        className="inset-x-[-48px] -top-12 bottom-0"
      >
        <m.div
          className="h-full w-full"
          style={{ backgroundImage: STARS_A }}
          animate={twinkle(5, 0)}
        />
      </Layer>
      <Layer
        {...layerProps}
        depth={0.07}
        className="inset-x-[-48px] -top-12 bottom-0"
      >
        <m.div
          className="h-full w-full"
          style={{ backgroundImage: STARS_B }}
          animate={twinkle(7, 2)}
        />
      </Layer>

      {/* house-coloured aurora */}
      <Layer {...layerProps} depth={0.1} className="inset-[-10%]">
        <m.div
          className="h-full w-full"
          style={{
            backgroundImage: `radial-gradient(48% 38% at 28% 20%, ${mix(30)}, transparent 70%), radial-gradient(40% 32% at 78% 34%, ${mix(16)}, transparent 70%)`,
          }}
          animate={reduced ? undefined : { x: [0, 36, 0], y: [0, 16, 0] }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
        />
      </Layer>

      {/* moon */}
      <Layer {...layerProps} depth={0.14} className="right-[11%] top-[8%]">
        <div
          className="relative"
          style={{ width: "clamp(70px, 10vw, 140px)", aspectRatio: "1" }}
        >
          <div
            className="absolute rounded-full"
            style={{
              inset: "-95%",
              backgroundImage: `radial-gradient(closest-side, ${mix(22, "rgba(255,240,205,0.22)")}, transparent)`,
            }}
          />
          <div
            className="absolute inset-0 rounded-full"
            style={{
              backgroundImage:
                "radial-gradient(circle at 34% 32%, #fffdf2 0%, #efe5c8 50%, #bdb192 100%)",
              boxShadow: "inset -8px -6px 16px rgba(60,50,30,0.35)",
            }}
          />
        </div>
      </Layer>

      {/* horizon glow behind the castle */}
      <Layer
        {...layerProps}
        depth={0.2}
        className="inset-x-0"
        style={{
          bottom: -EXT,
          height: "74vh",
          backgroundImage: `radial-gradient(70% 55% at 50% 100%, ${mix(34)}, transparent 72%)`,
        }}
      />

      {/* far ridge */}
      <Layer
        {...layerProps}
        depth={0.3}
        className="inset-x-[-48px]"
        style={{
          bottom: -EXT,
          height: `calc(46vh + ${EXT}px)`,
          minHeight: 340,
        }}
      >
        <svg
          viewBox="0 0 1600 640"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <path d={RIDGE_D} style={{ fill: mix(14, "#0b0713") }} />
        </svg>
      </Layer>

      {/* castle */}
      <Layer
        {...layerProps}
        depth={0.5}
        className="inset-x-[-48px]"
        style={{
          bottom: -EXT,
          height: `calc(54vh + ${EXT}px)`,
          minHeight: 380,
        }}
      >
        <svg
          viewBox="0 0 1600 640"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <path d={CASTLE_D} style={{ fill: mix(7, "#07050c") }} />
          {[0, 1, 2, 3].map((grp) => (
            <m.g
              key={grp}
              style={{ fill: mix(55, "#ffd592") }}
              animate={
                reduced ? undefined : { opacity: [0.65, 1, 0.78, 1, 0.65] }
              }
              transition={{
                duration: 5 + grp * 1.7,
                repeat: Infinity,
                ease: "easeInOut",
                delay: grp * 0.9,
              }}
            >
              {WINDOWS.filter((_, i) => i % 4 === grp).map(([x, y]) => (
                <g key={`${x}-${y}`}>
                  <rect
                    x={x - 4}
                    y={y - 4}
                    width={17}
                    height={23}
                    rx={6}
                    opacity={0.16}
                  />
                  <rect x={x} y={y} width={9} height={15} rx={4} />
                </g>
              ))}
            </m.g>
          ))}
        </svg>
      </Layer>

      {/* ground mist */}
      <Layer
        {...layerProps}
        depth={0.6}
        className="inset-x-[-48px]"
        style={{ bottom: -EXT, height: `calc(30vh + ${EXT}px)` }}
      >
        <m.div
          className="h-full w-[120%]"
          style={{
            backgroundImage: `linear-gradient(to top, ${mix(20, "rgba(20,14,26,0.55)")}, transparent 85%)`,
          }}
          animate={reduced ? undefined : { x: ["-6%", "0%", "-6%"] }}
          transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }}
        />
      </Layer>

      {/* snow, sparks, candles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* foreground pines */}
      <Layer
        {...layerProps}
        depth={1}
        className="inset-x-[-48px]"
        style={{
          bottom: -EXT,
          height: `calc(24vh + ${EXT}px)`,
          minHeight: 230,
        }}
      >
        <svg
          viewBox="0 0 1600 340"
          preserveAspectRatio="xMidYMax slice"
          className="h-full w-full"
        >
          <path d={TREES_D} style={{ fill: mix(4, "#030207") }} />
        </svg>
      </Layer>

      {/* vignette keeps the edges dark so content stays legible */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 85% 70% at 50% 42%, transparent 40%, rgba(2,1,5,0.6) 100%), linear-gradient(to bottom, rgba(5,3,8,0.5), transparent 24%)",
        }}
      />
    </div>
  );
}
