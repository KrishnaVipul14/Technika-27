"use client";

import Link from "next/link";
import { GraduationCap, Sparkles } from "lucide-react";
import { useEntitlements } from "@/components/auth-provider";
import { BackLink } from "@/components/coming-soon";
import { Eyebrow } from "@/components/ornaments";
import { Reveal } from "@/components/reveal";
import {
  BIT_PORTAL_NOTICE,
  canAccessPortal,
  type GatedPortal,
} from "@/lib/entitlements";

/**
 * Closes delegate / accommodation portals to BIT Patna students (they receive
 * an offline pass from the college) and explains why, in the same inner-page
 * layout as the rest of the site. Everyone else sees the page unchanged.
 */
export function BitPortalGuard({
  portal,
  children,
}: {
  portal: GatedPortal;
  children: React.ReactNode;
}) {
  const entitlements = useEntitlements();

  if (entitlements.loading || canAccessPortal(entitlements, portal)) {
    return <>{children}</>;
  }

  const notice = BIT_PORTAL_NOTICE[portal];
  return (
    <div className="inner-page">
      <div className="shell">
        <Reveal className="inner-hero centered">
          <Eyebrow>{notice.eyebrow}</Eyebrow>
          <div className="coming-soon-icon">
            <GraduationCap size={64} strokeWidth={1} />
          </div>
          <h1>
            {notice.title}
            <br />
            <em>{notice.emphasis}</em>
          </h1>
          <p>{notice.body}</p>
          <Link className="button button-gold" href="/events" style={{ marginTop: 25 }}>
            <Sparkles size={16} />
            Browse free events
          </Link>
          <BackLink />
        </Reveal>
      </div>
    </div>
  );
}
