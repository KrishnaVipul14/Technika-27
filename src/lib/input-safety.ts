/**
 * Input safety helpers shared by every form on the site.
 *
 * React already escapes rendered text, so the goals here are:
 *  - store clean, bounded data (no control characters, invisible characters
 *    or right-to-left overrides that can spoof names and emails);
 *  - enforce the same limits in JavaScript that the HTML attributes declare
 *    (attributes such as maxLength are trivially bypassed);
 *  - reject malformed emails / phone numbers before they reach Supabase or
 *    the backend;
 *  - slow down automated submissions (honeypot field + cooldown).
 *
 * The backend and database must still validate everything: these checks are
 * for data quality and abuse resistance, not a security boundary.
 */

export const INPUT_LIMITS = {
  name: 80,
  college: 160,
  email: 254,
  phone: 16,
  /** bcrypt (Supabase Auth) only uses the first 72 bytes of a password. */
  passwordBytes: 72,
  passwordMin: 12,
  message: 2000,
  search: 80,
  short: 100,
} as const;

// C0/C1 control characters except tab (\t) and newline (\n).
const CONTROL_CHARS = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F]/g;
// Zero-width characters, bidi embeddings/overrides/isolates, BOM, soft hyphen.
const INVISIBLE_CHARS = /[­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/**
 * Normalises free text: Unicode NFKC, strips control/invisible characters,
 * collapses whitespace (keeping line breaks when `multiline`), trims and caps
 * the length.
 */
export function cleanText(
  value: unknown,
  { max, multiline = false }: { max: number; multiline?: boolean },
): string {
  if (typeof value !== "string") return "";
  let text = value.normalize("NFKC").replace(INVISIBLE_CHARS, "");
  if (multiline) {
    text = text
      .replace(/\r\n?/g, "\n")
      .replace(CONTROL_CHARS, "")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n");
  } else {
    text = text.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ");
  }
  return text.trim().slice(0, max);
}

/** Same cleaning while the user is typing: keeps a trailing space. */
export function cleanTyping(value: string, max: number, multiline = false): string {
  const cleaned = value.normalize("NFC").replace(INVISIBLE_CHARS, "");
  return (multiline
    ? cleaned.replace(/\r\n?/g, "\n").replace(CONTROL_CHARS, "")
    : cleaned.replace(CONTROL_CHARS, "").replace(/\n/g, " ")
  ).slice(0, max);
}

/** Lowercased, trimmed email without invisible characters. */
export function cleanEmail(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFKC")
    .replace(INVISIBLE_CHARS, "")
    .replace(/\s+/g, "")
    .toLowerCase()
    .slice(0, INPUT_LIMITS.email);
}

const EMAIL_PATTERN =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;

export function isValidEmail(email: string): boolean {
  if (!email || email.length > INPUT_LIMITS.email) return false;
  const [local = "", domain = ""] = email.split("@");
  if (local.length > 64 || local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return false;
  }
  return EMAIL_PATTERN.test(email) && /\.[a-z]{2,}$/i.test(domain);
}

/** Keeps digits, spaces, `+`, `-` and parentheses while typing. */
export function sanitizePhoneTyping(value: string): string {
  return value.replace(/[^0-9+\-\s()]/g, "").slice(0, INPUT_LIMITS.phone + 9);
}

/** `+919876543210` style: optional leading +, digits only. */
export function normalizePhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  return (trimmed.startsWith("+") ? "+" : "") + digits;
}

export function isValidPhone(phone: string): boolean {
  return /^\+?\d{10,15}$/.test(phone);
}

/** Names: at least two letters, no digits-only or symbol-only values. */
export function isValidName(name: string, min = 2): boolean {
  const letters = name.match(/\p{L}/gu)?.length ?? 0;
  return name.length >= min && letters >= 2 && !/[<>{}[\]\\]/.test(name);
}

export function utf8Length(value: string): number {
  return new TextEncoder().encode(value).length;
}

export type PasswordProblem = "short" | "long" | "weak" | null;

/** 12+ characters, at most 72 bytes, at least one letter and one digit. */
export function checkNewPassword(password: string): PasswordProblem {
  if (password.length < INPUT_LIMITS.passwordMin) return "short";
  if (utf8Length(password) > INPUT_LIMITS.passwordBytes) return "long";
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return "weak";
  return null;
}

/** Hidden honeypot input name. Humans never fill it; naive bots do. */
export const HONEYPOT_FIELD = "website";

/** Props for a visually hidden honeypot input (kept out of the a11y tree). */
export const honeypotProps = {
  name: HONEYPOT_FIELD,
  type: "text",
  tabIndex: -1,
  autoComplete: "off",
  "aria-hidden": true,
  style: {
    position: "absolute",
    left: "-10000px",
    width: 1,
    height: 1,
    overflow: "hidden",
    opacity: 0,
  },
} as const;

export function isHoneypotFilled(form: FormData | HTMLFormElement): boolean {
  const data = form instanceof FormData ? form : new FormData(form);
  return String(data.get(HONEYPOT_FIELD) || "").trim().length > 0;
}

/**
 * Per-browser submit cooldown (e.g. contact form): returns seconds left, or 0
 * when a submission is allowed. Uses sessionStorage so a reload does not reset it.
 */
export function cooldownRemaining(key: string, seconds: number): number {
  try {
    const last = Number(sessionStorage.getItem(`cooldown:${key}`) || 0);
    const left = Math.ceil((last + seconds * 1000 - Date.now()) / 1000);
    return left > 0 ? left : 0;
  } catch {
    return 0;
  }
}

export function startCooldown(key: string): void {
  try {
    sessionStorage.setItem(`cooldown:${key}`, String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}

/**
 * Messages passed in a URL (e.g. `?message=` from the auth callback) are
 * attacker-controllable. Keep them short and plain, and drop anything that
 * looks like a link so a crafted URL cannot display phishing instructions.
 */
export function safeUrlMessage(value: unknown, max = 200): string | undefined {
  const text = cleanText(value, { max });
  if (!text || /https?:|www\.|[a-z0-9-]+\.(?:com|net|org|in|io|co|xyz|app)\b/i.test(text)) {
    return undefined;
  }
  return text;
}
