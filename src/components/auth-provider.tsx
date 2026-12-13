"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

import type { User } from "@supabase/supabase-js";
import { getSupabase } from "@/lib/supabase/client";
import { isEmailConfirmed } from "@/lib/auth/session-state";
import { houseFromValue, type House } from "@/lib/houses";
import { isBitMesraEmail } from "@/lib/bit-email";
import { useHouse } from "./house-provider";
import { assignHouseIfUnassigned } from "@/lib/assign-house";
import { computeEntitlements, type Entitlements } from "@/lib/entitlements";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  /** `profiles.is_bit` (or the BIT email rule) for the signed-in user. */
  isBit: boolean;
  entitlements: Entitlements;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  isBit: false,
  entitlements: computeEntitlements(),
});

export const useAuth = () => useContext(AuthContext);

/** Entitlements of the current visitor plus whether they are still resolving. */
export const useEntitlements = () => {
  const { entitlements, loading } = useContext(AuthContext);
  return { ...entitlements, loading };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isBit, setIsBit] = useState(false);
  const { setHouse } = useHouse();

  useEffect(() => {
    let active = true;
    let requestId = 0;
    const client = getSupabase();

    // Resolves the user's house and whether their profile marks them as BIT.
    const resolveProfile = async (
      value: User,
    ): Promise<{ house: House; isBit: boolean }> => {
      const computedIsBit = isBitMesraEmail(value.email);
      const metadataHouse = (): House =>
        houseFromValue(value.user_metadata?.house) || "default";

      // The profiles row is the source of truth. Metadata is retained only as
      // a compatibility fallback for older accounts that predate that row.
      if (client) {
        const { data } = await client
          .from("profiles")
          .select("house, is_bit")
          .eq("id", value.id)
          .maybeSingle();
        const isBit = computedIsBit || data?.is_bit === true;

        // Repair `is_bit` on verified BIT student emails even if an earlier row stored false
        if (computedIsBit && (!data || data.is_bit !== true)) {
          try {
            if (data) {
              await client
                .from("profiles")
                .update({ is_bit: true })
                .eq("id", value.id);
            } else {
              await client.from("profiles").upsert(
                {
                  id: value.id,
                  full_name:
                    (value.user_metadata?.full_name as string) ||
                    (value.user_metadata?.display_name as string) ||
                    value.email?.split("@")[0] ||
                    "Wizard",
                  college: (value.user_metadata?.college as string) || "",
                  phone: (value.user_metadata?.phone as string) || "",
                  is_bit: true,
                },
                { onConflict: "id" },
              );
            }
          } catch {
            /* best-effort sync */
          }
        }

        const profileHouse = houseFromValue(data?.house);
        if (profileHouse && profileHouse !== "default") return { house: profileHouse, isBit };

        // If no canonical house is assigned, assign one on first login
        const { house: assignedHouse } = await assignHouseIfUnassigned(
          value.id,
        );
        if (assignedHouse && assignedHouse !== "default") return { house: assignedHouse, isBit };
        return { house: metadataHouse(), isBit };
      }

      return { house: metadataHouse(), isBit: computedIsBit };
    };

    const apply = async (value: User | null) => {
      const currentRequest = ++requestId;
      if (!active) return;
      const verifiedUser = isEmailConfirmed(value) ? value : null;
      setUser(verifiedUser);
      if (!verifiedUser) {
        setIsBit(false);
        setHouse("default");
        setLoading(false);
        return;
      }
      setLoading(true);
      const { house, isBit: resolvedIsBit } = await resolveProfile(
        verifiedUser,
      ).catch(() => ({
        house: houseFromValue(verifiedUser.user_metadata?.house) || "default",
        isBit: isBitMesraEmail(verifiedUser.email),
      }));
      if (!active || currentRequest !== requestId) return;
      setIsBit(resolvedIsBit);
      setHouse(house);
      setLoading(false);
    };

    if (!client) {
      const timer = window.setTimeout(() => void apply(null), 0);
      return () => {
        active = false;
        window.clearTimeout(timer);
      };
    }

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      // Let Supabase finish its auth callback before making the profile query.
      window.setTimeout(() => void apply(session?.user || null), 0);
    });

    void client.auth
      .getUser()
      .then(({ data }) => apply(data.user))
      .catch(() => apply(null));

    return () => {
      active = false;
      requestId += 1;
      subscription.unsubscribe();
    };
  }, [setHouse]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isBit,
      entitlements: computeEntitlements({
        email: user?.email,
        isBitFlag: isBit,
      }),
    }),
    [user, loading, isBit],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
