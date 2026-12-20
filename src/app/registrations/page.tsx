import Link from "next/link";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/registrations");

export default function RegistrationsPage() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/registrations" />
      <section className="shell inner-hero centered">
        <h1>Registrations</h1>
        <p>Get your delegate pass, explore the alumni reunion and browse the Technika ’27 event registry.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link className="button button-gold" href="/alumni#alumni-registration">Alumni registration details</Link>
          <Link className="button button-glass" href="/delegate">Delegate pass</Link>
          <Link className="button button-glass" href="/events">Event registry</Link>
        </div>
        <p className="mt-5">Alumni registration has yet to open. Check the event registry for open events.</p>
      </section>
    </div>
  );
}
