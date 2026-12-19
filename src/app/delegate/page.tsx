import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { BackLink, SoonBadge } from "@/components/coming-soon";
import { Eyebrow } from "@/components/ornaments";
import { Reveal } from "@/components/reveal";
import { BitPortalGuard } from "@/components/bit-portal-guard";
import { DelegatePortal } from "@/components/delegate/delegate-portal";
import registryStyles from "@/components/alumni-registry.module.css";
import { delegateConfig } from "@/lib/delegate/config";
import { Users } from "lucide-react";

export const metadata = createPageMetadata("/delegate");

function ComingSoon() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/delegate" />
      <div className="shell">
        <Reveal className="inner-hero centered">
          <Eyebrow>The Inter-Academy Alliance</Eyebrow>
          <div className="coming-soon-icon">
            <Users size={64} strokeWidth={1} />
          </div>
          <h1>
            Delegate
            <br />
            <em>Conclave</em>
          </h1>
          <p>
            College delegation passes, campus ambassador opportunities,
            <br />
            and contingent registration — all coming soon.
          </p>
          <SoonBadge>Delegate portal coming soon</SoonBadge>
          <BackLink />
        </Reveal>
      </div>
    </div>
  );
}

/**
 * Shows "coming soon" until NEXT_PUBLIC_DELEGATE_PORTAL=open is set at build
 * time (see src/lib/delegate/config.ts). BIT Patna students always see the
 * offline-pass notice instead.
 */
export default function DelegatePage() {
  return (
    <BitPortalGuard portal="delegate">
      {delegateConfig.portalOpen ? (
        <div className={`inner-page ${registryStyles.page}`}>
          <BreadcrumbsSchema path="/delegate" />
          <DelegatePortal />
        </div>
      ) : (
        <ComingSoon />
      )}
    </BitPortalGuard>
  );
}
