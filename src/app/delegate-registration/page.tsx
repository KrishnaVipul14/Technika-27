import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { BackLink, SoonBadge } from "@/components/coming-soon";
import { Eyebrow } from "@/components/ornaments";
import { Reveal } from "@/components/reveal";
import { BitPortalGuard } from "@/components/bit-portal-guard";
import { DelegateSolo } from "@/components/delegate/delegate-solo";
import registryStyles from "@/components/alumni-registry.module.css";
import { delegateConfig } from "@/lib/delegate/config";
import { UserPlus } from "lucide-react";

export const metadata = createPageMetadata("/delegate-registration");

function ComingSoon() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/delegate-registration" />
      <div className="shell">
        <Reveal className="inner-hero centered">
          <Eyebrow>Individual Delegate</Eyebrow>
          <div className="coming-soon-icon">
            <UserPlus size={64} strokeWidth={1} />
          </div>
          <h1>
            Delegate
            <br />
            <em>Registration</em>
          </h1>
          <p>
            Register as an individual delegate from your college —
            <br />
            registration portal opening soon.
          </p>
          <SoonBadge>Delegate registration coming soon</SoonBadge>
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
export default function DelegateRegistrationPage() {
  return (
    <BitPortalGuard portal="delegate">
      {delegateConfig.portalOpen ? (
        <div className={`inner-page ${registryStyles.page}`}>
          <BreadcrumbsSchema path="/delegate-registration" />
          <DelegateSolo />
        </div>
      ) : (
        <ComingSoon />
      )}
    </BitPortalGuard>
  );
}
