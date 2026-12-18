/**
 * Matches BIT Patna student emails: an optional programme prefix, the Patna
 * campus roll number `15xxx`, a two-digit batch year, and the official
 * `bitmesra.ac.in` domain (the `birmesra` spelling seen on some issued IDs is
 * accepted too for .2x), e.g. `15001.24@bitmesra.ac.in`, `btech15042.25@bitmesra.ac.in`.
 * Programme-prefixed .1x addresses on the official domain also qualify.
 *
 * The domain is anchored to the end of the address so look-alike domains such
 * as `x15001.24@bitmesra.example.com` are never treated as BIT students.
 */
export const BIT_EMAIL_REGEX = /^(?:[a-z]*15\d{3}\.2\d@bi[tr]mesra|[a-z]+15\d{3}\.1\d@bitmesra)\.ac\.in$/i;

/**
 * Individually approved addresses that should be treated as BIT Patna students
 * even though they do not match the roll-number format (for example, staff or
 * students with legacy addresses). Keep entries lowercase.
 */
export const BIT_EMAIL_ALLOWLIST: readonly string[] = [];

const allowlist = new Set(BIT_EMAIL_ALLOWLIST.map((e) => e.toLowerCase()));

/** Returns `true` when the email belongs to a BIT Patna student. */
export function isBitMesraEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return BIT_EMAIL_REGEX.test(normalized) || allowlist.has(normalized);
}
