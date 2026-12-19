import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { BackLink, SoonBadge } from "@/components/coming-soon";
import { Eyebrow } from "@/components/ornaments";
import { Reveal } from "@/components/reveal";
import { BitPortalGuard } from "@/components/bit-portal-guard";
import { BedDouble } from "lucide-react";
import { Stage } from "@/components/Ink";
import { AccommodationDesk } from "@/components/accommodation-desk";

export const metadata = createPageMetadata("/accommodation");

/** Shows "coming soon" until NEXT_PUBLIC_ACCOMMODATION_PORTAL=open at build time. */
const PORTAL_OPEN = process.env.NEXT_PUBLIC_ACCOMMODATION_PORTAL === "open";

export default function AccommodationPage() {
  return (
    <BitPortalGuard portal="accommodation">
      {PORTAL_OPEN ? (
        <Stage mist>
          <BreadcrumbsSchema path="/accommodation" />
          <AccommodationDesk />
        </Stage>
      ) : (
        <ComingSoon />
      )}
    </BitPortalGuard>
  );
}

function ComingSoon() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/accommodation" />
      <div className="shell">
        <Reveal className="inner-hero centered">
          <Eyebrow>Guest Quarters</Eyebrow>
          <div className="coming-soon-icon">
            <BedDouble size={64} strokeWidth={1} />
          </div>
          <h1>
            Festival
            <br />
            <em>Accommodation</em>
          </h1>
          <p>
            Accommodation details for visiting delegates and participants
            <br />
            are being arranged. Stay tuned for booking information.
          </p>
          <SoonBadge>Accommodation details coming soon</SoonBadge>
          <BackLink />
        </Reveal>
      </div>
    </div>
  );
}
