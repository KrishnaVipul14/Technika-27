import { isBitMesraEmail } from "@/lib/bit-email";

/**
 * Single source of truth for what a visitor is entitled to.
 *
 * BIT Patna students:
 *  - register for every event free of charge;
 *  - receive their festival pass offline from the college, so the delegate
 *    (solo + group) and accommodation portals are closed to them.
 *
 * The frontend uses these rules to shape the UI. The backend must enforce the
 * same rules independently — never trust the browser for pricing or access.
 */
export interface Entitlements {
  isBitStudent: boolean;
  /** Event registration is free (no payment step). */
  isEventFreeEligible: boolean;
  canAccessDelegate: boolean;
  canAccessAccommodation: boolean;
}

export type GatedPortal = "delegate" | "accommodation";

export function computeEntitlements({
  email,
  isBitFlag,
}: {
  email?: string | null;
  /** `profiles.is_bit` from Supabase, when known. */
  isBitFlag?: boolean | null;
} = {}): Entitlements {
  const isBitStudent = isBitMesraEmail(email) || isBitFlag === true;

  return {
    isBitStudent,
    isEventFreeEligible: isBitStudent,
    canAccessDelegate: !isBitStudent,
    canAccessAccommodation: !isBitStudent,
  };
}

export function canAccessPortal(
  entitlements: Entitlements,
  portal: GatedPortal,
): boolean {
  return portal === "delegate"
    ? entitlements.canAccessDelegate
    : entitlements.canAccessAccommodation;
}

export const BIT_PORTAL_NOTICE: Record<
  GatedPortal,
  { eyebrow: string; title: string; emphasis: string; body: string }
> = {
  delegate: {
    eyebrow: "BIT Patna students",
    title: "Your pass is",
    emphasis: "already yours.",
    body: "BIT Patna students receive their festival pass offline from the college, so delegate passes are not needed. Event registration is free for you.",
  },
  accommodation: {
    eyebrow: "BIT Patna students",
    title: "You are",
    emphasis: "already home.",
    body: "Accommodation is arranged for visiting delegates only. As a BIT Patna student you can register for every event free of charge.",
  },
};
