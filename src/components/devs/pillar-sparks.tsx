"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";

type Spark = {
  angle: number;
  radius: number;
  y: number;
  rise: number;
  size: number;
  phase: number;
  hot: boolean;
};

/**
 * Embers that spiral up around the pillar beam. They speed up while the
 * pillar turns (`speed` is written by the pillar each frame) and pause when
 * the stage is off screen.
 */
export function PillarSparks({
  colors,
  speed,
}: {
  colors: { top: string; mid: string };
  speed: RefObject<number>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorRef = useRef(colors);

  useEffect(() => {
    colorRef.current = colors;
  }, [colors]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return undefined;

    let w = 0;
    let h = 0;
    let sparks: Spark[] = [];
    let frame = 0;
    let last = 0;
    let boost = 0;
    let visible = false;

    const spawn = (y?: number): Spark => ({
      angle: Math.random() * Math.PI * 2,
      radius: 30 + Math.random() * Math.min(w * 0.45, 400),
      y: y ?? h + Math.random() * 40,
      rise: 18 + Math.random() * 40,
      size: 0.6 + Math.random() * 1.8,
      phase: Math.random() * Math.PI * 2,
      hot: Math.random() < 0.35,
    });

    const resize = () => {
      // Tiny glowing dots don't need retina resolution; 1x keeps the fill cost low.
      const dpr = 1;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 640 ? 40 : 80;
      sparks = Array.from({ length: count }, () => spawn(Math.random() * h));
    };

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      // Smooth the pillar's turning speed into a gentle boost.
      boost +=
        (Math.min(speed.current ?? 0, 0.6) * 10 - boost) *
        (1 - Math.exp(-dt * 4));

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const cx = w / 2;
      const { top, mid } = colorRef.current;

      for (const s of sparks) {
        s.angle += (0.35 + boost * 1.6) * dt;
        s.y -= s.rise * (1 + boost * 2.5) * dt;
        if (s.y < -20) Object.assign(s, spawn());

        const depth = (Math.sin(s.angle) + 1) / 2; // 1 = in front of the beam
        const x = cx + Math.cos(s.angle) * s.radius;
        const life = Math.min(1, s.y / (h * 0.25)); // fade out near the top
        const twinkle = 0.6 + 0.4 * Math.sin(now / 300 + s.phase);
        const alpha = (0.25 + 0.75 * depth) * life * twinkle;
        const r = s.size * (0.6 + 0.7 * depth);

        ctx.fillStyle = s.hot ? top : mid;
        ctx.globalAlpha = alpha * 0.18;
        ctx.beginPath();
        ctx.arc(x, s.y, r * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      frame = visible ? requestAnimationFrame(draw) : 0;
    };

    const start = () => {
      if (frame || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
    };
  }, [speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-1/2 h-full w-[min(100%,900px)] -translate-x-1/2"
      style={{ zIndex: 50 }}
    />
  );
}
