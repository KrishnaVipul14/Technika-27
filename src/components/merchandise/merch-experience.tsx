"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useSpring,
  type Variants,
} from "motion/react";
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Lock,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  Shirt,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { useHouse } from "@/components/house-provider";
import { getLogoPalette } from "@/components/dynamic-loading/house-palette";
import { getSupabase } from "@/lib/supabase/client";
import { MerchBackdrop } from "./merch-backdrop";

/* -------------------------------------------------------------------------- */
/*  Config & types                                                            */
/* -------------------------------------------------------------------------- */

type ProductType = "jacket" | "tee" | "combo";

/** Flip to `true` once final prices are confirmed to re-enable direct checkout. */
const SALES_OPEN = false;

interface ProductImage {
  src: string;
  alt: string;
  label: string;
}

interface MerchProduct {
  id: "2474" | "2475" | "2476";
  type: ProductType;
  kicker: string;
  title: string;
  tagline: string;
  price: number | null;
  originalPrice: number | null;
  icon: LucideIcon;
  images: readonly ProductImage[];
}

interface CheckoutItem {
  productId: MerchProduct["id"];
  size: string;
  quantity: number;
}

interface CartItem extends CheckoutItem {
  key: string;
  type: ProductType;
  title: string;
  price: number | null;
  image?: string;
}

interface MerchOrder {
  id: string;
  title: string;
  status?: string;
  payment_url?: string;
  size?: string;
  amount?: number;
  quantity: number;
}

const PRODUCTS: readonly MerchProduct[] = [
  {
    id: "2474",
    type: "jacket",
    kicker: "Winter outerwear",
    title: "Official Bit Mesra Jacket",
    tagline: "Full-zip winter jacket with crest & campus emblem.",
    price: null,
    originalPrice: null,
    icon: Shirt,
    images: [
      {
        src: "/images/merch_front.png",
        alt: "Official Bit Mesra Jacket front with Technika ’27 crest",
        label: "Front",
      },
      {
        src: "/images/merch_back.png",
        alt: "Official Bit Mesra Jacket back with BIT Mesra print",
        label: "Back",
      },
    ],
  },
  {
    id: "2475",
    type: "tee",
    kicker: "Festival tee",
    title: "Technika T-Shirt",
    tagline: "Combed-cotton festival tee with the Technika ’27 insignia.",
    price: null,
    originalPrice: null,
    icon: Shirt,
    images: [],
  },
  {
    id: "2476",
    type: "combo",
    kicker: "Bundle · Best value",
    title: "Technika Combo",
    tagline: "Jacket + T-Shirt bundle, each sized independently.",
    price: null,
    originalPrice: null,
    icon: Gift,
    images: [],
  },
];

const SIZES = ["S", "M", "L", "XL", "XXL", "XXXL"] as const;
const CART_STORAGE_KEY = "technika:merch-cart:v1";

const BASE_API_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "/api"
).replace(/\/$/, "");

/* -------------------------------------------------------------------------- */
/*  Motion presets                                                            */
/* -------------------------------------------------------------------------- */

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

const cardIn: Variants = {
  hidden: { opacity: 0, y: 28, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.65,
      ease: EASE,
      when: "beforeChildren",
      staggerChildren: 0.05,
    },
  },
};

const VIEWPORT = { once: true, amount: 0.1 } as const;

const cn = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

const brandMix = (pct: number) =>
  `color-mix(in srgb, var(--brand, #d6a44a) ${pct}%, transparent)`;

/* -------------------------------------------------------------------------- */
/*  Network & environment helpers                                             */
/* -------------------------------------------------------------------------- */

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const client = getSupabase();
  if (!client) return headers;
  try {
    const {
      data: { session },
    } = await client.auth.getSession();
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }
  } catch {
    /* backend handles unauthenticated fallback cleanly */
  }
  return headers;
}

async function fetchJson<T = Record<string, unknown>>(
  url: string,
  options?: RequestInit,
): Promise<{ resp: Response; data: T }> {
  const resp = await fetch(url, options);
  let data = {} as T;
  try {
    data = (await resp.json()) as T;
  } catch {
    data = {} as T;
  }
  return { resp, data };
}

function detectInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /FBAN|FBAV|Instagram|Line|MicroMessenger|Snapchat|LinkedInApp|WhatsApp|Twitter/i.test(
    navigator.userAgent || "",
  );
}

const emptySubscribe = () => () => {};

function readStoredCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CartItem =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as CartItem).key === "string" &&
          typeof (item as CartItem).productId === "string" &&
          typeof (item as CartItem).size === "string" &&
          typeof (item as CartItem).quantity === "number" &&
          (item as CartItem).quantity >= 1,
      )
      .map((item) => {
        const live = PRODUCTS.find((p) => p.id === item.productId);
        return {
          ...item,
          price: live ? live.price : null,
        };
      });
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/*  Official Technika '27 Crest Mark                                          */
/* -------------------------------------------------------------------------- */

const CREST_SHAPES = [
  "M95 131 L245 287 H653 L704 341 V1053 L862 885 V316 L703 131 Z",
  "M763 131 L898 287 H1116 L1262 131 Z",
  "M507 323 H636 L671 360 V1053 L507 885 Z",
] as const;

function TechnikaCrestLogo() {
  const { house } = useHouse();
  const palette = getLogoPalette(house);
  const gradId = `merch-tk-${useId().replace(/:/g, "")}`;

  return (
    <m.div
      aria-hidden="true"
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.65, ease: EASE }}
      className="relative flex items-center gap-2.5 rounded-2xl border border-brand-border/60 bg-[#140d09]/90 px-3.5 py-2 shadow-[0_12px_32px_-12px_rgba(0,0,0,0.85)]"
    >
      <svg
        viewBox="94 130 1169 924"
        className="size-7 shrink-0 overflow-visible sm:size-8"
        focusable="false"
      >
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1="0"
            y1="131"
            x2="0"
            y2="1053"
          >
            <stop offset="0" stopColor={palette.top} />
            <stop offset="0.5" stopColor={palette.mid} />
            <stop offset="1" stopColor={palette.bottom} />
          </linearGradient>
        </defs>
        {CREST_SHAPES.map((d) => (
          <path key={d} d={d} fill={`url(#${gradId})`} />
        ))}
      </svg>
      <div className="flex flex-col leading-none">
        <span className="font-cinzel text-xs font-semibold tracking-[0.16em] text-[#faf2e1]">
          TECHNIKA
        </span>
        <span className="mt-0.5 font-jakarta text-[10px] font-semibold tracking-[0.26em] text-fg-brand">
          EDITION ’27
        </span>
      </div>
    </m.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-jakarta text-[11px] font-medium uppercase tracking-[0.14em] text-[#d9c4a0]">
        {label}
      </span>
      {children}
    </div>
  );
}

function SizeChips({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (size: string) => void;
  label: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap gap-1.5"
    >
      {SIZES.map((s) => {
        const active = s === value;
        return (
          <m.button
            key={s}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(s)}
            whileTap={{ scale: 0.92 }}
            className={cn(
              "h-8 min-w-10 cursor-pointer rounded-full border px-2.5 font-jakarta text-xs font-semibold transition-colors duration-200",
              active
                ? "border-brand bg-brand text-brand-on shadow-glow-brand"
                : "border-white/10 bg-white/[0.04] text-[#eadbc0] hover:border-brand-border hover:text-fg-brand",
            )}
          >
            {s}
          </m.button>
        );
      })}
    </div>
  );
}

function QtyStepper({
  value,
  onChange,
  label,
  max = 5,
  allowZeroRemove = false,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  max?: number;
  allowZeroRemove?: boolean;
}) {
  const willRemove = allowZeroRemove && value <= 1;
  const btn =
    "grid size-8 cursor-pointer place-items-center rounded-full text-[#eadbc0] transition-colors hover:text-fg-brand disabled:cursor-not-allowed disabled:opacity-35";
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex w-fit items-center rounded-full border border-white/10 bg-white/[0.04] p-0.5"
    >
      <m.button
        type="button"
        aria-label={
          willRemove
            ? `Remove ${label.toLowerCase()}`
            : `Decrease ${label.toLowerCase()}`
        }
        disabled={!allowZeroRemove && value <= 1}
        onClick={() => onChange(value - 1)}
        whileTap={{ scale: 0.86 }}
        className={cn(
          btn,
          willRemove && "hover:bg-rose-500/15 hover:text-rose-300",
        )}
      >
        <Minus size={13} />
      </m.button>
      <span className="grid w-8 place-items-center overflow-hidden font-jakarta text-xs font-semibold tabular-nums text-[#faf2e1]">
        <m.span
          key={value}
          initial={{ y: 8, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.22, ease: EASE }}
        >
          {value}
        </m.span>
      </span>
      <m.button
        type="button"
        aria-label={`Increase ${label.toLowerCase()}`}
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        whileTap={{ scale: 0.86 }}
        className={btn}
      >
        <Plus size={13} />
      </m.button>
    </div>
  );
}

function PriceTag({
  price,
  originalPrice,
}: {
  price: number | null;
  originalPrice: number | null;
}) {
  if (price == null) {
    return (
      <div className="flex items-center justify-between gap-2">
        <span className="font-cinzel text-lg font-medium tracking-wide text-fg-brand">
          Price TBA
        </span>
        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-jakarta text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
          Coming soon
        </span>
      </div>
    );
  }
  const save = originalPrice != null ? originalPrice - price : 0;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div className="flex items-baseline gap-2.5">
        <span className="font-cinzel text-2xl font-semibold tabular-nums text-fg-brand">
          ₹{price.toLocaleString("en-IN")}
        </span>
        {originalPrice != null && (
          <span className="font-jakarta text-xs text-zinc-500 line-through tabular-nums">
            ₹{originalPrice.toLocaleString("en-IN")}
          </span>
        )}
      </div>
      {save > 0 && (
        <span className="rounded-full border border-brand-border/60 bg-brand-soft px-2.5 py-0.5 font-jakarta text-[10px] font-semibold uppercase tracking-[0.14em] text-fg-brand">
          Save ₹{save}
        </span>
      )}
    </div>
  );
}

function ProductActionRow({
  justAdded,
  busy,
  onAddToCart,
  onBuy,
}: {
  justAdded: boolean;
  busy: boolean;
  onAddToCart: () => void;
  onBuy: () => void;
}) {
  const buyDisabled = !SALES_OPEN || busy;
  return (
    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1.15fr_0.85fr]">
      <m.button
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.97 }}
        onClick={onAddToCart}
        className={cn(
          "inline-flex h-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-2xl border px-4 font-jakarta text-[13px] font-semibold transition-all duration-200",
          justAdded
            ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200 shadow-[0_0_24px_-10px_rgba(16,185,129,0.5)]"
            : "border-brand-border bg-brand text-brand-on shadow-glow-brand hover:bg-brand-hover",
        )}
      >
        {justAdded ? (
          <>
            <Check size={15} />
            Added to cart
          </>
        ) : (
          <>
            <ShoppingBag size={15} />
            Add to cart
          </>
        )}
      </m.button>

      <m.button
        type="button"
        disabled={buyDisabled}
        aria-disabled={buyDisabled}
        title={
          SALES_OPEN
            ? "Proceed straight to checkout"
            : "Checkout unlocks once pricing is finalized"
        }
        whileTap={buyDisabled ? undefined : { scale: 0.97 }}
        onClick={onBuy}
        className={cn(
          "inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border px-4 font-jakarta text-[13px] font-medium transition-all duration-200",
          buyDisabled
            ? "cursor-not-allowed border-white/10 bg-white/[0.03] text-zinc-400/65"
            : "cursor-pointer border-brand-border/75 bg-white/[0.04] text-[#faf2e1] hover:border-brand hover:bg-brand-soft hover:text-fg-brand",
        )}
      >
        {SALES_OPEN ? (
          <>
            {busy ? "Wait…" : "Buy now"}
            <ArrowUpRight size={15} />
          </>
        ) : (
          <>
            <Lock size={13} />
            Buy now
          </>
        )}
      </m.button>
    </div>
  );
}

function PhotoPending({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="relative grid size-32 place-items-center sm:size-36">
        <m.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-dashed border-brand-border/70"
          animate={{ rotate: 360 }}
          transition={{ duration: 48, ease: "linear", repeat: Infinity }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-3.5 rounded-full border border-white/[0.07]"
        />
        <Icon size={36} strokeWidth={1.2} className="text-fg-brand" />
      </div>
      <p className="absolute inset-x-0 bottom-5 text-center font-[family-name:var(--font-hand)] text-base text-[#e6cfab]/80">
        Preview arriving shortly
      </p>
    </div>
  );
}

function CrossfadeImages({
  images,
  index,
  sizes,
  priority,
  className = "object-contain p-4",
}: {
  images: readonly ProductImage[];
  index: number;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <>
      {images.map((img, i) => (
        <m.div
          key={img.src}
          className="absolute inset-0"
          initial={false}
          animate={{
            opacity: i === index ? 1 : 0,
            scale: i === index ? 1 : 0.96,
          }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <Image
            src={img.src}
            alt={img.alt}
            fill
            sizes={sizes}
            priority={priority && i === 0}
            draggable={false}
            className={className}
          />
        </m.div>
      ))}
    </>
  );
}

function BrowserNotice() {
  const isInApp = useSyncExternalStore(
    emptySubscribe,
    detectInAppBrowser,
    () => false,
  );
  const [dismissed, setDismissed] = useState(false);

  return (
    <AnimatePresence initial>
      {isInApp && !dismissed && (
        <m.div
          key="in-app-notice"
          role="region"
          aria-label="External browser recommendation"
          className="overflow-hidden"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <div className="pb-6">
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-400/35 bg-[#1b120b]/95 p-4 text-sm text-[#f4ebd6] sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-500/15 text-amber-300">
                  <AlertTriangle size={18} />
                </span>
                <div>
                  <p className="font-cinzel text-sm font-medium text-[#faf2e1]">
                    Open in Chrome or Safari for smooth checkout
                  </p>
                  <p className="mt-0.5 font-jakarta text-xs leading-relaxed text-[#d9c9a3]/85">
                    In-app browsers can block payment tabs. Tap the menu and
                    choose <strong>Open in Browser</strong>.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                className="self-end rounded-full border border-white/15 px-3.5 py-1.5 font-jakarta text-xs font-medium text-zinc-200 transition hover:border-brand-border hover:bg-white/5 sm:self-center"
              >
                Dismiss
              </button>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------------------------------------------------- */
/*  Product stage + card (all 3 equally sized)                                */
/* -------------------------------------------------------------------------- */

function ProductStage({
  product,
  view,
  onView,
  onOpen,
  priority = false,
}: {
  product: MerchProduct;
  view: number;
  onView: (i: number) => void;
  onOpen: () => void;
  priority?: boolean;
}) {
  const rotX = useSpring(0, { stiffness: 120, damping: 18 });
  const rotY = useSpring(0, { stiffness: 120, damping: 18 });
  const hasImages = product.images.length > 0;

  return (
    <div
      className="relative isolate aspect-[4/3] w-full overflow-hidden border-b border-white/[0.07]"
      style={{
        perspective: 1000,
        backgroundImage:
          "radial-gradient(ellipse at 50% 42%, #2b1c12 0%, #160e0a 62%, #0b0606 100%)",
      }}
      onPointerMove={(e) => {
        if (!hasImages || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        rotY.set(((e.clientX - r.left) / r.width - 0.5) * 9);
        rotX.set(-((e.clientY - r.top) / r.height - 0.5) * 6);
      }}
      onPointerLeave={() => {
        rotX.set(0);
        rotY.set(0);
      }}
    >
      {/* Candlelit spotlight */}
      <m.div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundImage: `radial-gradient(62% 56% at 50% 42%, ${brandMix(28)}, transparent 72%)`,
        }}
        animate={{ opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {hasImages ? (
        <>
          <div
            aria-hidden="true"
            className="absolute bottom-[10%] left-1/2 h-4 w-[52%] -translate-x-1/2"
            style={{
              backgroundImage:
                "radial-gradient(closest-side, rgba(0,0,0,0.72), transparent)",
            }}
          />
          <m.div
            className="absolute inset-0 cursor-pointer"
            style={{ rotateX: rotX, rotateY: rotY }}
            onClick={onOpen}
          >
            <m.div
              className="absolute inset-0"
              animate={{ y: [0, -6, 0] }}
              transition={{
                duration: 6.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <CrossfadeImages
                images={product.images}
                index={view}
                priority={priority}
                sizes="(max-width: 768px) 92vw, (max-width: 1200px) 46vw, 360px"
              />
            </m.div>
          </m.div>

          <button
            type="button"
            onClick={onOpen}
            aria-label={`View ${product.title} larger`}
            className="absolute right-3 top-3 z-10 grid size-9 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/60 text-[#eadbc0] transition hover:border-brand hover:text-fg-brand"
          >
            <Maximize2 size={14} />
          </button>

          {product.images.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">
              <div
                role="tablist"
                aria-label={`${product.title} view`}
                className="relative flex rounded-full border border-white/10 bg-black/65 p-1"
              >
                <m.span
                  aria-hidden="true"
                  className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-brand"
                  animate={{ x: view === 0 ? "0%" : "100%" }}
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
                {product.images.map((img, i) => (
                  <button
                    key={img.src}
                    type="button"
                    role="tab"
                    aria-selected={i === view}
                    onClick={() => onView(i)}
                    className={cn(
                      "relative z-10 w-16 cursor-pointer rounded-full px-2.5 py-1 font-jakarta text-[11px] font-semibold transition-colors duration-200",
                      i === view
                        ? "text-brand-on"
                        : "text-[#eadbc0] hover:text-fg-brand",
                    )}
                  >
                    {img.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <PhotoPending icon={product.icon} />
      )}
    </div>
  );
}

interface CardProps {
  product: MerchProduct;
  priority?: boolean;
  sizes: Record<string, string>;
  setSize: (key: string, value: string) => void;
  qty: number;
  setQty: (n: number) => void;
  busy: boolean;
  justAdded: boolean;
  onAddToCart: () => void;
  onBuy: () => void;
  onOpen: () => void;
}

function ProductCard({
  product,
  priority = false,
  sizes,
  setSize,
  qty,
  setQty,
  busy,
  justAdded,
  onAddToCart,
  onBuy,
  onOpen,
}: CardProps) {
  const [view, setView] = useState(0);
  const isCombo = product.type === "combo";

  return (
    <m.div
      variants={cardIn}
      initial="hidden"
      whileInView="show"
      viewport={VIEWPORT}
      className="h-full"
    >
      <m.article
        whileHover={{ y: -4 }}
        transition={{ duration: 0.35, ease: EASE }}
        className="group relative flex h-full flex-col overflow-hidden rounded-[26px] border border-white/[0.08] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.95)] transition-colors duration-300 hover:border-brand-border"
        style={{
          backgroundImage:
            "linear-gradient(180deg, rgba(27,18,13,0.92), rgba(13,8,8,0.95))",
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 z-20 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--brand), transparent)",
          }}
        />

        <ProductStage
          product={product}
          view={view}
          onView={setView}
          onOpen={onOpen}
          priority={priority}
        />

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.18em] text-fg-brand">
            {product.kicker}
          </p>
          <h2 className="mt-1 font-cinzel text-xl font-medium leading-tight text-[#f7f2e7]">
            {product.title}
          </h2>
          <p className="mt-1.5 font-jakarta text-[13px] leading-relaxed text-zinc-300/85">
            {product.tagline}
          </p>

          <div className="mt-auto pt-5">
            <div className="border-t border-white/[0.08] pt-4">
              <PriceTag
                price={product.price}
                originalPrice={product.originalPrice}
              />
            </div>

            <div className="mt-3.5 space-y-3 rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
              {isCombo ? (
                <>
                  <Field label="Jacket size">
                    <SizeChips
                      label="Jacket size"
                      value={sizes[`${product.id}_jacket`] || "M"}
                      onChange={(v) => setSize(`${product.id}_jacket`, v)}
                    />
                  </Field>
                  <Field label="T-shirt size">
                    <SizeChips
                      label="T-shirt size"
                      value={sizes[`${product.id}_tshirt`] || "M"}
                      onChange={(v) => setSize(`${product.id}_tshirt`, v)}
                    />
                  </Field>
                </>
              ) : (
                <Field label="Size">
                  <SizeChips
                    label={`${product.title} size`}
                    value={sizes[product.id] || "M"}
                    onChange={(v) => setSize(product.id, v)}
                  />
                </Field>
              )}

              <div className="flex items-center justify-between pt-0.5">
                <span className="font-jakarta text-[11px] font-medium uppercase tracking-[0.14em] text-[#d9c4a0]">
                  Quantity
                </span>
                <QtyStepper
                  label={`${product.title} quantity`}
                  value={qty}
                  onChange={setQty}
                />
              </div>
            </div>

            {/* Action row: Add to cart + Buy now */}
            <ProductActionRow
              justAdded={justAdded}
              busy={busy}
              onAddToCart={onAddToCart}
              onBuy={onBuy}
            />
          </div>
        </div>
      </m.article>
    </m.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Overlays: Gallery, Cart Drawer, Orders Drawer                             */
/* -------------------------------------------------------------------------- */

function GalleryDialog({
  product,
  index,
  setIndex,
  size,
  onSizeChange,
  qty,
  onQtyChange,
  busy,
  justAdded,
  onAddToCart,
  onBuy,
  onClose,
}: {
  product: MerchProduct;
  index: number;
  setIndex: (i: number) => void;
  size: string;
  onSizeChange: (s: string) => void;
  qty: number;
  onQtyChange: (n: number) => void;
  busy: boolean;
  justAdded: boolean;
  onAddToCart: () => void;
  onBuy: () => void;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => panelRef.current?.focus({ preventScroll: true }), []);
  const last = product.images.length - 1;

  return (
    <m.div
      key="gallery"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      className="fixed inset-x-0 bottom-0 top-14 z-40 grid place-items-center bg-black/80 p-4 sm:top-16 lg:top-[72px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <m.div
        ref={panelRef}
        tabIndex={-1}
        data-overlay-panel
        data-lenis-prevent
        className="relative max-h-full w-full max-w-4xl overflow-y-auto overscroll-contain rounded-[28px] border border-brand-border/70 bg-[#110a08] p-5 text-[#f7f2e7] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.95)] outline-none sm:p-7"
        initial={{ opacity: 0, y: 26, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.42, ease: EASE }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent, var(--brand), transparent)",
          }}
        />

        <div className="mb-5 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <p className="font-jakarta text-xs font-semibold uppercase tracking-[0.18em] text-fg-brand">
              {product.kicker}
            </p>
            <h3 className="mt-1 font-cinzel text-2xl font-medium text-[#faf2e1]">
              {product.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-brand-border hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          <div
            className="relative aspect-[4/4] overflow-hidden rounded-2xl border border-white/[0.08] md:col-span-7"
            style={{
              backgroundImage:
                "radial-gradient(ellipse at 50% 42%, #2b1c12 0%, #160e0a 62%, #0b0606 100%)",
            }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0"
              style={{
                backgroundImage: `radial-gradient(62% 56% at 50% 42%, ${brandMix(28)}, transparent 72%)`,
              }}
            />
            <CrossfadeImages
              images={product.images}
              index={index}
              sizes="(max-width: 768px) 92vw, 520px"
              priority
            />

            <button
              type="button"
              aria-label="Previous view"
              onClick={() => setIndex(Math.max(0, index - 1))}
              disabled={index === 0}
              className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/65 text-white transition hover:border-brand disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>
            <button
              type="button"
              aria-label="Next view"
              onClick={() => setIndex(Math.min(last, index + 1))}
              disabled={index >= last}
              className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/15 bg-black/65 text-white transition hover:border-brand disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>
          </div>

          <m.div
            className="flex flex-col justify-between gap-5 md:col-span-5"
            variants={stagger}
            initial="hidden"
            animate="show"
          >
            <div className="space-y-4">
              <m.div variants={rise} className="flex gap-2.5">
                {product.images.map((img, i) => (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Show ${img.label.toLowerCase()} view`}
                    aria-current={i === index}
                    className={cn(
                      "relative size-20 shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-[#1a110c] transition-all duration-200",
                      i === index
                        ? "border-brand shadow-glow-brand"
                        : "border-white/15 opacity-65 hover:opacity-100",
                    )}
                  >
                    <Image
                      src={img.src}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-contain p-1.5"
                    />
                  </button>
                ))}
              </m.div>

              <m.p
                variants={rise}
                className="font-jakarta text-sm leading-relaxed text-zinc-300/90"
              >
                {product.tagline}
              </m.p>

              <m.div
                variants={rise}
                className="space-y-3 rounded-2xl border border-white/[0.07] bg-black/25 p-3.5"
              >
                <Field label="Size">
                  <SizeChips
                    label={`${product.title} size`}
                    value={size}
                    onChange={onSizeChange}
                  />
                </Field>
                <div className="flex items-center justify-between">
                  <span className="font-jakarta text-[11px] font-medium uppercase tracking-[0.14em] text-[#d9c4a0]">
                    Quantity
                  </span>
                  <QtyStepper
                    label={`${product.title} quantity`}
                    value={qty}
                    onChange={onQtyChange}
                  />
                </div>
              </m.div>
            </div>

            <m.div
              variants={rise}
              className="space-y-3 border-t border-white/[0.08] pt-4"
            >
              <PriceTag
                price={product.price}
                originalPrice={product.originalPrice}
              />
              <ProductActionRow
                justAdded={justAdded}
                busy={busy}
                onAddToCart={onAddToCart}
                onBuy={onBuy}
              />
            </m.div>
          </m.div>
        </div>
      </m.div>
    </m.div>
  );
}

function CartDrawer({
  items,
  subtotal,
  comboDiscount,
  total,
  hasUnknownPrice,
  busy,
  onClose,
  onUpdateQty,
  onRemove,
  onClear,
  onCheckout,
}: {
  items: CartItem[];
  subtotal: number;
  comboDiscount: number;
  total: number;
  hasUnknownPrice: boolean;
  busy: boolean;
  onClose: () => void;
  onUpdateQty: (key: string, qty: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => panelRef.current?.focus({ preventScroll: true }), []);

  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const checkoutDisabled = !SALES_OPEN || busy;

  return (
    <m.div
      key="cart"
      className="fixed inset-x-0 bottom-0 top-14 z-40 flex justify-end bg-black/75 sm:top-16 lg:top-[72px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <m.aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        data-overlay-panel
        data-lenis-prevent
        className="relative flex h-full w-full max-w-md flex-col border-l border-brand-border/60 bg-[#0e0809] text-[#f7f2e7] shadow-[-30px_0_90px_-20px_rgba(0,0,0,0.9)] outline-none"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{
          x: "100%",
          transition: { duration: 0.34, ease: [0.4, 0, 0.9, 0.4] },
        }}
        transition={{ type: "spring", stiffness: 290, damping: 32, mass: 0.9 }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-10 left-0 w-px"
          style={{
            background:
              "linear-gradient(180deg, transparent, var(--brand), transparent)",
          }}
        />

        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div>
            <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.2em] text-fg-brand">
              Quartermaster’s satchel
            </p>
            <h3 className="mt-0.5 font-cinzel text-2xl font-medium text-[#faf2e1]">
              Your cart{totalCount > 0 ? ` (${totalCount})` : ""}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="cursor-pointer rounded-full border border-white/15 px-3 py-1.5 font-jakarta text-xs font-medium text-zinc-300 transition hover:border-brand-border hover:text-fg-brand"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-brand-border hover:text-white"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          <AnimatePresence mode="popLayout" initial={false}>
            {items.length === 0 ? (
              <m.div
                key="empty-cart"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="grid place-items-center gap-3 px-6 py-20 text-center"
              >
                <span className="relative grid size-20 place-items-center">
                  <m.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border border-dashed border-brand-border/70"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 40,
                      ease: "linear",
                      repeat: Infinity,
                    }}
                  />
                  <ShoppingBag
                    size={26}
                    strokeWidth={1.3}
                    className="text-fg-brand"
                  />
                </span>
                <p className="font-cinzel text-lg text-[#f7f2e7]">
                  Your cart is empty
                </p>
                <p className="max-w-[26ch] font-jakarta text-xs leading-relaxed text-zinc-400">
                  Pick a size on any piece and tap Add to cart to pack your
                  provisions.
                </p>
              </m.div>
            ) : (
              <m.ul key="cart-list" layout className="space-y-3">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <m.li
                      key={item.key}
                      layout
                      initial={{ opacity: 0, y: 16, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{
                        opacity: 0,
                        x: 30,
                        scale: 0.96,
                        transition: { duration: 0.25, ease: EASE },
                      }}
                      transition={{ duration: 0.35, ease: EASE }}
                      className="rounded-2xl border border-brand-border/45 bg-[#170e0b] p-4"
                    >
                      <div className="flex gap-3.5">
                        <div className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-[#23160f]">
                          {item.image ? (
                            <Image
                              src={item.image}
                              alt={item.title}
                              fill
                              sizes="64px"
                              className="object-contain p-1.5"
                            />
                          ) : (
                            <Shirt size={22} className="text-fg-brand" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="truncate font-cinzel text-sm font-medium text-[#faf2e1]">
                                {item.title}
                              </h4>
                              <p className="mt-0.5 font-jakarta text-xs text-zinc-400">
                                Size: {item.size}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemove(item.key)}
                              aria-label={`Remove ${item.title}`}
                              className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-full text-zinc-400 transition hover:bg-white/[0.06] hover:text-rose-300"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-3">
                            <QtyStepper
                              label={`${item.title} cart quantity`}
                              value={item.quantity}
                              max={10}
                              allowZeroRemove
                              onChange={(q) => onUpdateQty(item.key, q)}
                            />
                            <span className="font-cinzel text-sm font-semibold tabular-nums text-fg-brand">
                              {item.price != null
                                ? `₹${(item.price * item.quantity).toLocaleString("en-IN")}`
                                : "Price TBA"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </m.li>
                  ))}
                </AnimatePresence>
              </m.ul>
            )}
          </AnimatePresence>
        </div>

        {items.length > 0 && (
          <div className="border-t border-white/[0.08] bg-[#120a09] px-6 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between font-jakarta text-zinc-300">
                <span>Subtotal</span>
                <span className="tabular-nums">
                  {hasUnknownPrice
                    ? "Price TBA"
                    : `₹${subtotal.toLocaleString("en-IN")}`}
                </span>
              </div>
              {!hasUnknownPrice && comboDiscount > 0 && (
                <div className="flex items-center justify-between font-jakarta text-xs text-emerald-300">
                  <span>Combo bundle savings</span>
                  <span className="tabular-nums">
                    -₹{comboDiscount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between border-t border-white/[0.08] pt-2.5">
                <span className="font-cinzel text-base text-[#faf2e1]">
                  Total
                </span>
                <span className="font-cinzel text-xl font-semibold tabular-nums text-fg-brand">
                  {hasUnknownPrice
                    ? "Price TBA"
                    : `₹${total.toLocaleString("en-IN")}`}
                </span>
              </div>
            </div>

            <m.button
              type="button"
              disabled={checkoutDisabled}
              aria-disabled={checkoutDisabled}
              whileTap={checkoutDisabled ? undefined : { scale: 0.98 }}
              onClick={onCheckout}
              className={cn(
                "mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border px-5 font-jakarta text-xs font-semibold uppercase tracking-[0.14em] transition",
                checkoutDisabled
                  ? "cursor-not-allowed border-white/10 bg-white/[0.04] text-zinc-400/70"
                  : "cursor-pointer border-brand-border bg-brand text-brand-on shadow-glow-brand hover:bg-brand-hover",
              )}
            >
              {SALES_OPEN ? (
                <>
                  {busy ? "Processing…" : "Checkout"}
                  <ArrowUpRight size={15} />
                </>
              ) : (
                <>
                  <Lock size={13} />
                  Checkout disabled · Price TBA
                </>
              )}
            </m.button>
          </div>
        )}
      </m.aside>
    </m.div>
  );
}

function statusStyle(status?: string) {
  if (status === "PAID")
    return "border border-emerald-400/35 bg-emerald-500/15 text-emerald-300";
  if (status === "PENDING")
    return "border border-amber-400/35 bg-amber-500/15 text-amber-300";
  return "border border-white/15 bg-white/[0.06] text-zinc-300";
}

function OrdersDrawer({
  orders,
  loading,
  error,
  checkingId,
  onClose,
  onRefresh,
  onCheck,
}: {
  orders: MerchOrder[];
  loading: boolean;
  error: string | null;
  checkingId: string | null;
  onClose: () => void;
  onRefresh: () => void;
  onCheck: (id: string) => void;
}) {
  const panelRef = useRef<HTMLElement>(null);
  useEffect(() => panelRef.current?.focus({ preventScroll: true }), []);

  const view = loading
    ? "loading"
    : error
      ? "error"
      : orders.length === 0
        ? "empty"
        : "list";

  return (
    <m.div
      key="orders"
      className="fixed inset-x-0 bottom-0 top-14 z-40 flex justify-end bg-black/75 sm:top-16 lg:top-[72px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <m.aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="My merchandise orders"
        data-overlay-panel
        data-lenis-prevent
        className="relative flex h-full w-full max-w-md flex-col border-l border-brand-border/60 bg-[#0e0809] text-[#f7f2e7] shadow-[-30px_0_90px_-20px_rgba(0,0,0,0.9)] outline-none"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{
          x: "100%",
          transition: { duration: 0.34, ease: [0.4, 0, 0.9, 0.4] },
        }}
        transition={{ type: "spring", stiffness: 290, damping: 32, mass: 0.9 }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-10 left-0 w-px"
          style={{
            background:
              "linear-gradient(180deg, transparent, var(--brand), transparent)",
          }}
        />

        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div>
            <p className="font-jakarta text-[11px] font-semibold uppercase tracking-[0.2em] text-fg-brand">
              The quartermaster’s ledger
            </p>
            <h3 className="mt-0.5 font-cinzel text-2xl font-medium text-[#faf2e1]">
              My orders
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-jakarta text-xs font-medium text-zinc-200 transition hover:border-brand-border hover:text-fg-brand disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close orders"
              className="grid size-9 cursor-pointer place-items-center rounded-full border border-white/15 bg-white/[0.04] text-zinc-300 transition hover:border-brand-border hover:text-white"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <AnimatePresence mode="wait" initial={false}>
            {view === "loading" && (
              <m.div
                key="loading"
                className="space-y-3"
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                {[0, 1, 2].map((i) => (
                  <m.div
                    key={i}
                    className="h-28 rounded-2xl border border-white/[0.06] bg-white/[0.04]"
                    animate={{ opacity: [0.35, 0.75, 0.35] }}
                    transition={{
                      duration: 1.6,
                      repeat: Infinity,
                      delay: i * 0.18,
                      ease: "easeInOut",
                    }}
                  />
                ))}
                <p className="pt-2 text-center font-jakarta text-xs text-zinc-400">
                  Consulting the ledger…
                </p>
              </m.div>
            )}

            {view === "error" && (
              <m.div
                key="error"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4, ease: EASE }}
                className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-[#1b120b] p-4 text-sm text-[#eadbc0]"
              >
                <ShieldAlert
                  size={18}
                  className="mt-0.5 shrink-0 text-amber-300"
                />
                <div>
                  <p className="font-medium text-[#faf2e1]">
                    Ledger unavailable
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                    {error}
                  </p>
                </div>
              </m.div>
            )}

            {view === "empty" && (
              <m.div
                key="empty"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="grid place-items-center gap-3 px-6 py-16 text-center"
              >
                <span className="relative grid size-20 place-items-center">
                  <m.span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border border-dashed border-brand-border/70"
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 40,
                      ease: "linear",
                      repeat: Infinity,
                    }}
                  />
                  <ScrollText
                    size={26}
                    strokeWidth={1.3}
                    className="text-fg-brand"
                  />
                </span>
                <p className="font-cinzel text-lg text-[#f7f2e7]">
                  No orders yet
                </p>
                <p className="max-w-[28ch] font-jakarta text-xs leading-relaxed text-zinc-400">
                  Your jacket, tee, and combo orders will appear here once you
                  place an order.
                </p>
              </m.div>
            )}

            {view === "list" && (
              <m.ul
                key="list"
                className="space-y-3"
                variants={stagger}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0 }}
              >
                {orders.map((order) => (
                  <m.li
                    key={order.id}
                    variants={rise}
                    className="rounded-2xl border border-brand-border/50 bg-[#170e0b] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-jakarta text-[11px] text-zinc-400">
                          Order{" "}
                          <span className="font-mono text-zinc-300">
                            {order.id}
                          </span>
                        </p>
                        <span
                          className={cn(
                            "mt-1.5 inline-block rounded-full px-2.5 py-0.5 font-jakarta text-[11px] font-semibold",
                            statusStyle(order.status),
                          )}
                        >
                          {order.status || "Unknown"}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="font-cinzel text-lg font-semibold tabular-nums text-fg-brand">
                          {order.amount
                            ? `₹${order.amount.toLocaleString("en-IN")}`
                            : "—"}
                        </div>
                        <button
                          type="button"
                          disabled={checkingId === order.id}
                          onClick={() => onCheck(order.id)}
                          className="mt-1 cursor-pointer font-jakarta text-xs font-medium text-[#e6cfab] underline-offset-4 hover:text-fg-brand hover:underline disabled:opacity-50"
                        >
                          {checkingId === order.id
                            ? "Checking…"
                            : "Check status"}
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-white/[0.07] pt-3 font-jakarta text-sm font-medium text-[#faf2e1]">
                      {order.title}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 font-jakarta text-xs text-zinc-400">
                      {order.size && <span>Size: {order.size}</span>}
                      <span>Quantity: {order.quantity}</span>
                    </div>

                    {order.payment_url && order.status !== "PAID" && (
                      <a
                        href={order.payment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-brand py-2.5 font-jakarta text-sm font-semibold text-brand-on shadow-glow-brand transition hover:bg-brand-hover"
                      >
                        Complete payment
                        <ArrowUpRight size={14} />
                      </a>
                    )}
                  </m.li>
                ))}
              </m.ul>
            )}
          </AnimatePresence>
        </div>
      </m.aside>
    </m.div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export function MerchandiseExperience() {
  const { user } = useAuth();

  const [modalProduct, setModalProduct] = useState<MerchProduct | null>(null);
  const [modalIndex, setModalIndex] = useState(0);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>(
    {},
  );
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [checkingOutId, setCheckingOutId] = useState<string | null>(null);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  const [orders, setOrders] = useState<MerchOrder[]>([]);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);

  const [notice, setNotice] = useState<{ id: number; text: string } | null>(
    null,
  );
  const noticeTimerRef = useRef<number | null>(null);
  const addedTimerRef = useRef<number | null>(null);
  const noticeIdRef = useRef(0);

  const overlayOpen = modalProduct !== null || ordersOpen || cartOpen;

  /* Hydrate & persist cart safely after mount */
  useEffect(() => {
    const t = window.setTimeout(() => {
      setCart(readStoredCart());
      setCartHydrated(true);
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      /* ignore storage quota or private mode issues */
    }
  }, [cart, cartHydrated]);

  const showNotice = useCallback((text: string, ms = 2800) => {
    noticeIdRef.current += 1;
    setNotice({ id: noticeIdRef.current, text });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, ms);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
    },
    [],
  );

  const openProduct = (product: MerchProduct) => {
    if (product.images.length === 0) return;
    setModalIndex(0);
    setModalProduct(product);
  };
  const closeModal = useCallback(() => setModalProduct(null), []);
  const closeOrders = useCallback(() => setOrdersOpen(false), []);
  const closeCart = useCallback(() => setCartOpen(false), []);

  const fetchOrders = useCallback(async () => {
    if (!user) return;
    setLoadingOrders(true);
    setOrdersError(null);
    setOrders([]);
    try {
      const headers = await getAuthHeaders();
      const { resp, data } = await fetchJson<{
        orders?: Array<{
          id: string;
          paymentStatus?: string;
          paymentUrl?: string;
          item?: { type?: string; size?: string; quantity?: number };
        }>;
        message?: string;
      }>(`${BASE_API_URL}/merch/orders`, { headers });

      if (!resp.ok) {
        setOrdersError(
          data?.message ||
            "The order ledger isn’t connected yet. Your past orders will appear here once it is.",
        );
        return;
      }

      if (data && Array.isArray(data.orders)) {
        setOrders(
          data.orders.map((o) => {
            const product = PRODUCTS.find((p) => p.type === o.item?.type);
            const qty = o.item?.quantity ?? 1;
            return {
              id: o.id,
              title: product?.title ?? "Technika Merch",
              status: o.paymentStatus,
              payment_url: o.paymentUrl,
              size: o.item?.size,
              amount:
                product && product.price != null
                  ? product.price * qty
                  : undefined,
              quantity: qty,
            };
          }),
        );
      }
    } catch (err) {
      console.error("Failed to fetch orders", err);
      setOrdersError(
        "Unable to reach the order ledger right now. Please try again shortly.",
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [user]);

  const openOrders = () => {
    setCartOpen(false);
    setOrdersOpen(true);
    void fetchOrders();
  };

  const resolveItemSelection = useCallback(
    (p: MerchProduct) => {
      const qty = quantities[p.id] || 1;
      const size =
        p.type === "combo"
          ? `Jacket: ${selectedSizes[`${p.id}_jacket`] || "M"}, T-Shirt: ${selectedSizes[`${p.id}_tshirt`] || "M"}`
          : selectedSizes[p.id] || "M";
      return { size, qty };
    },
    [quantities, selectedSizes],
  );

  const addToCart = useCallback(
    (p: MerchProduct) => {
      const { size, qty } = resolveItemSelection(p);
      const key = `${p.id}::${size}`;

      setCart((prev) => {
        const idx = prev.findIndex((entry) => entry.key === key);
        if (idx >= 0) {
          return prev.map((entry, i) =>
            i === idx
              ? { ...entry, quantity: Math.min(10, entry.quantity + qty) }
              : entry,
          );
        }
        return [
          ...prev,
          {
            key,
            productId: p.id,
            type: p.type,
            title: p.title,
            price: p.price,
            size,
            quantity: qty,
            image: p.images[0]?.src,
          },
        ];
      });

      setRecentlyAddedId(p.id);
      if (addedTimerRef.current) window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = window.setTimeout(() => {
        setRecentlyAddedId(null);
      }, 1300);

      showNotice(`Added ${p.title} (${size}) to cart.`);
    },
    [resolveItemSelection, showNotice],
  );

  const updateCartQty = useCallback(
    (key: string, qty: number) => {
      if (qty <= 0) {
        setCart((prev) => prev.filter((item) => item.key !== key));
        showNotice("Removed item from cart.");
        return;
      }
      const clamped = Math.max(1, Math.min(10, qty));
      setCart((prev) =>
        prev.map((item) =>
          item.key === key ? { ...item, quantity: clamped } : item,
        ),
      );
    },
    [showNotice],
  );

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    showNotice("Cart cleared.");
  }, [showNotice]);

  const cartSummary = useMemo(() => {
    const hasUnknownPrice = cart.some((item) => item.price == null);
    const subtotal = cart.reduce(
      (sum, item) => sum + (item.price ?? 0) * item.quantity,
      0,
    );
    const jacketPrice =
      PRODUCTS.find((p) => p.type === "jacket")?.price ?? null;
    const teePrice = PRODUCTS.find((p) => p.type === "tee")?.price ?? null;
    const comboPrice = PRODUCTS.find((p) => p.type === "combo")?.price ?? null;

    const jacketCount = cart
      .filter((i) => i.type === "jacket")
      .reduce((s, i) => s + i.quantity, 0);
    const teeCount = cart
      .filter((i) => i.type === "tee")
      .reduce((s, i) => s + i.quantity, 0);
    const pairs = Math.min(jacketCount, teeCount);
    const comboDiscount =
      jacketPrice != null && teePrice != null && comboPrice != null
        ? pairs * Math.max(0, jacketPrice + teePrice - comboPrice)
        : 0;
    return {
      count: cart.reduce((s, i) => s + i.quantity, 0),
      hasUnknownPrice,
      subtotal,
      comboDiscount,
      total: Math.max(0, subtotal - comboDiscount),
    };
  }, [cart]);

  const handleCheckout = async (
    itemsToBuy: CheckoutItem[],
    fromCart = false,
  ) => {
    if (!SALES_OPEN) {
      showNotice("Checkout is currently disabled until pricing is announced.");
      return;
    }
    if (!user) {
      showNotice("Please sign in to complete your purchase.");
      return;
    }
    const item = itemsToBuy[0];
    if (!item) return;
    const product = PRODUCTS.find((p) => p.id === item.productId);
    if (!product) return;

    const paymentTab = window.open("about:blank", "_blank");
    const closePaymentTab = () => {
      if (paymentTab && !paymentTab.closed) paymentTab.close();
    };
    try {
      if (paymentTab) paymentTab.opener = null;
    } catch {
      /* ignore cross-window restriction */
    }
    const willUseNewTab = Boolean(paymentTab);
    showNotice(
      willUseNewTab
        ? `Preparing your order for ${itemsToBuy.length > 1 ? `${itemsToBuy.length} items` : product.title}…`
        : "Popup blocked — continuing payment in this tab…",
    );

    setCheckingOutId(fromCart ? "cart" : item.productId);

    try {
      const headers = await getAuthHeaders();

      let profile: {
        full_name?: string | null;
        phone?: string | null;
        college?: string | null;
      } = {};
      try {
        const client = getSupabase();
        if (client && user.id) {
          const { data } = await client
            .from("profiles")
            .select("full_name, phone, college")
            .eq("id", user.id)
            .maybeSingle();
          if (data) profile = data;
        }
      } catch (e) {
        console.warn("Failed to fetch profile for checkout", e);
      }

      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const fallbackName =
        (typeof meta.full_name === "string" && meta.full_name.trim()) ||
        (typeof meta.display_name === "string" && meta.display_name.trim()) ||
        (typeof meta.name === "string" && meta.name.trim()) ||
        user.email?.split("@")[0] ||
        "Technika User";

      const mappedItems = itemsToBuy.map((entry) => {
        const prod = PRODUCTS.find((p) => p.id === entry.productId);
        return {
          type: prod?.type ?? "jacket",
          quantity: Number(entry.quantity) || 1,
          size: entry.size,
        };
      });

      const payload = {
        name: profile.full_name?.trim() || fallbackName,
        phone:
          profile.phone?.trim() ||
          (typeof meta.phone === "string" ? meta.phone.trim() : "") ||
          "0000000000",
        college:
          profile.college?.trim() ||
          (typeof meta.college === "string" ? meta.college.trim() : "") ||
          "BIT Patna",
        item: mappedItems[0],
        ...(mappedItems.length > 1 ? { items: mappedItems } : {}),
      };

      const { resp, data } = await fetchJson<{
        paymentUrl?: string;
        payment_url?: string;
        message?: string;
      }>(`${BASE_API_URL}/merch/order`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      });

      if (!resp.ok) {
        closePaymentTab();
        showNotice(
          data?.message || "Checkout isn’t active yet. Please try again soon.",
          3600,
        );
        return;
      }

      if (fromCart) {
        setCart([]);
        setCartOpen(false);
      }

      const url = data.paymentUrl || data.payment_url;
      if (url) {
        if (willUseNewTab) {
          try {
            if (paymentTab && !paymentTab.closed) {
              paymentTab.location.href = url;
              showNotice("Payment page opened in a new tab.");
              return;
            }
          } catch (e) {
            console.error("Tab redirection failed", e);
            closePaymentTab();
          }
        }
        closePaymentTab();
        window.location.assign(url);
      } else {
        closePaymentTab();
        showNotice(data.message || "Order placed.");
        openOrders();
      }
    } catch (err) {
      closePaymentTab();
      console.error("Booking error:", err);
      showNotice("Unable to start your order right now. Please try again.");
    } finally {
      setCheckingOutId(null);
    }
  };

  const checkOrderStatus = async (orderId: string) => {
    setCheckingOrderId(orderId);
    try {
      const headers = await getAuthHeaders();
      const { resp, data } = await fetchJson<{
        status?: string;
        paymentUrl?: string;
        message?: string;
      }>(`${BASE_API_URL}/merch/order/${orderId}`, { headers });

      if (!resp.ok) {
        showNotice(data?.message || "Could not refresh the order status.");
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: data.status ?? o.status,
                payment_url: data.paymentUrl ?? o.payment_url,
              }
            : o,
        ),
      );
      if (data.status) showNotice(`Order status: ${data.status}`);
    } catch {
      showNotice("Failed to update the order status.");
    } finally {
      setCheckingOrderId(null);
    }
  };

  const buy = (p: MerchProduct) => {
    const { size, qty } = resolveItemSelection(p);
    void handleCheckout([{ productId: p.id, size, quantity: qty }]);
  };

  /* Escape closes the top-most overlay */
  useEffect(() => {
    if (!overlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (ordersOpen) closeOrders();
      else if (cartOpen) closeCart();
      else closeModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlayOpen, ordersOpen, cartOpen, closeOrders, closeCart, closeModal]);

  /* Page scroll lock while an overlay is open */
  useEffect(() => {
    if (!overlayOpen) return;
    const body = document.body;
    const docEl = document.documentElement;
    const scrollY = window.scrollY || window.pageYOffset;
    const prev = {
      overflow: body.style.overflow,
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      html: docEl.style.overflow,
    };
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    docEl.style.overflow = "hidden";
    return () => {
      docEl.style.overflow = prev.html || "";
      body.style.overflow = prev.overflow || "";
      body.style.position = prev.position || "";
      body.style.top = prev.top || "";
      body.style.width = prev.width || "";
      window.scrollTo(0, scrollY);
    };
  }, [overlayOpen]);

  /* Stop touch-scrolling the page behind an overlay */
  useEffect(() => {
    if (!overlayOpen) return;
    const onTouchMove = (e: TouchEvent) => {
      const target = e.target;
      if (target instanceof Element && target.closest("[data-overlay-panel]"))
        return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => document.removeEventListener("touchmove", onTouchMove);
  }, [overlayOpen]);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <div
          className="relative isolate min-h-screen overflow-x-clip bg-[#07050a] text-[#f4ebd6]"
          style={{ "--gold": "var(--fg-brand, #d6a44a)" } as CSSProperties}
        >
          <MerchBackdrop frozen={overlayOpen} />

          <div className="relative z-10 mx-auto max-w-6xl px-5 pb-40 pt-32 sm:px-8 sm:pb-52 sm:pt-36">
            {/* Compact header so the 3 products appear first */}
            <header className="mb-8 flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-4">
                <TechnikaCrestLogo />
                <div>
                  <h1 className="font-cinzel text-2xl font-medium leading-tight text-[#f7f2e7] sm:text-3xl">
                    Official Merchandise
                  </h1>
                  <p className="mt-0.5 font-jakarta text-xs text-zinc-300/85 sm:text-sm">
                    Pick your fit and pack your cart — pricing will be revealed
                    shortly.
                  </p>
                </div>
              </div>

              {user && (
                <div className="flex items-center gap-2.5 self-start sm:self-center">
                  <m.button
                    type="button"
                    onClick={openOrders}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-black/45 px-4 py-2 font-jakarta text-xs font-semibold uppercase tracking-[0.14em] text-[#eadbc0] transition-colors hover:border-brand-border hover:text-fg-brand"
                  >
                    <ScrollText size={14} />
                    My orders
                    {orders.length > 0 && (
                      <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] tabular-nums text-fg-brand">
                        {orders.length}
                      </span>
                    )}
                  </m.button>
                </div>
              )}
            </header>

            <BrowserNotice />

            {/* Equal 3-column grid for all 3 buyable products */}
            <section
              aria-label="Official merchandise catalogue"
              className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {PRODUCTS.map((p, i) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  priority={i === 0}
                  sizes={selectedSizes}
                  setSize={(key, value) =>
                    setSelectedSizes((s) => ({ ...s, [key]: value }))
                  }
                  qty={quantities[p.id] || 1}
                  setQty={(n) =>
                    setQuantities((q) => ({
                      ...q,
                      [p.id]: Math.max(1, Math.min(5, n)),
                    }))
                  }
                  busy={checkingOutId === p.id}
                  justAdded={recentlyAddedId === p.id}
                  onAddToCart={() => addToCart(p)}
                  onBuy={() => buy(p)}
                  onOpen={() => openProduct(p)}
                />
              ))}
            </section>
          </div>

          {/* Product gallery */}
          <AnimatePresence>
            {modalProduct && (
              <GalleryDialog
                key="gallery"
                product={modalProduct}
                index={modalIndex}
                setIndex={setModalIndex}
                size={selectedSizes[modalProduct.id] || "M"}
                onSizeChange={(s) =>
                  setSelectedSizes((prev) => ({
                    ...prev,
                    [modalProduct.id]: s,
                  }))
                }
                qty={quantities[modalProduct.id] || 1}
                onQtyChange={(n) =>
                  setQuantities((prev) => ({
                    ...prev,
                    [modalProduct.id]: Math.max(1, Math.min(5, n)),
                  }))
                }
                busy={checkingOutId === modalProduct.id}
                justAdded={recentlyAddedId === modalProduct.id}
                onAddToCart={() => addToCart(modalProduct)}
                onBuy={() => {
                  buy(modalProduct);
                  closeModal();
                }}
                onClose={closeModal}
              />
            )}
          </AnimatePresence>

          {/* Shopping cart drawer */}
          <AnimatePresence>
            {cartOpen && (
              <CartDrawer
                key="cart"
                items={cart}
                subtotal={cartSummary.subtotal}
                comboDiscount={cartSummary.comboDiscount}
                total={cartSummary.total}
                hasUnknownPrice={cartSummary.hasUnknownPrice}
                busy={checkingOutId === "cart"}
                onClose={closeCart}
                onUpdateQty={updateCartQty}
                onRemove={removeFromCart}
                onClear={clearCart}
                onCheckout={() =>
                  void handleCheckout(
                    cart.map(({ productId, size, quantity }) => ({
                      productId,
                      size,
                      quantity,
                    })),
                    true,
                  )
                }
              />
            )}
          </AnimatePresence>

          {/* Orders drawer */}
          <AnimatePresence>
            {ordersOpen && (
              <OrdersDrawer
                key="orders"
                orders={orders}
                loading={loadingOrders}
                error={ordersError}
                checkingId={checkingOrderId}
                onClose={closeOrders}
                onRefresh={() => void fetchOrders()}
                onCheck={(id) => void checkOrderStatus(id)}
              />
            )}
          </AnimatePresence>

          {/* Sticky top-right Cart trigger below the navbar */}
          <AnimatePresence>
            {!overlayOpen && (
              <m.div
                key="floating-cart"
                initial={{ opacity: 0, y: -12, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.94 }}
                transition={{ duration: 0.3, ease: EASE }}
                className="fixed right-4 top-[68px] z-40 sm:right-6 sm:top-[76px] lg:right-8 lg:top-[84px]"
              >
                <m.button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label={`Open shopping cart${cartSummary.count > 0 ? ` (${cartSummary.count} items)` : ""}`}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-brand-border/85 bg-[#140d09]/95 px-4 py-2.5 font-jakarta text-xs font-semibold uppercase tracking-[0.14em] text-[#faf2e1] shadow-[0_14px_38px_-10px_rgba(0,0,0,0.9),0_0_20px_-10px_var(--brand)] backdrop-blur-md transition-colors hover:border-brand hover:bg-[#1e130d]"
                >
                  <ShoppingBag size={15} className="text-fg-brand" />
                  <span>Cart</span>
                  <AnimatePresence>
                    {cartSummary.count > 0 && (
                      <m.span
                        key={cartSummary.count}
                        initial={{ scale: 0.4, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.4, opacity: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 22,
                        }}
                        className="grid min-w-5 place-items-center rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-brand-on"
                      >
                        {cartSummary.count}
                      </m.span>
                    )}
                  </AnimatePresence>
                </m.button>
              </m.div>
            )}
          </AnimatePresence>

          {/* Toast */}
          <div className="pointer-events-none fixed inset-x-0 bottom-8 z-[60] flex justify-center px-4 sm:bottom-10">
            <AnimatePresence mode="wait">
              {notice && (
                <m.div
                  key={notice.id}
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 12, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="pointer-events-auto flex max-w-[92vw] items-center gap-3 rounded-full border border-brand-border bg-[#130c08] px-5 py-2.5 font-jakarta text-xs font-medium text-[#faf2e1] shadow-[0_16px_45px_rgba(0,0,0,0.85)] sm:text-sm"
                >
                  <Sparkles size={14} className="shrink-0 text-fg-brand" />
                  <span>{notice.text}</span>
                </m.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}
