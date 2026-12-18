import Link from "next/link";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { festival } from "@/lib/festival";
import { festivalContact } from "@/lib/festival-contact";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/delegate");

export default function DelegatePage() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/delegate" />
      <div className="shell pb-16">
        <header className="inner-hero centered">
          <h1>Visiting College Delegates</h1>
          <p>{festival.dateLabel} · {festivalContact.address}</p>
        </header>
        <div className="mx-auto grid max-w-4xl gap-5 sm:grid-cols-2">
          <section className="rounded-lg border border-white/15 p-6">
            <h2 className="font-cinzel text-xl">College contingents</h2>
            <p className="my-3">Browse event formats, team sizes and venue information before planning your contingent. Check the registry for open events.</p>
            <Link href="/events" className="underline">Event registry</Link>
          </section>
          <section id="campus-stays" className="rounded-lg border border-white/15 p-6">
            <h2 className="font-cinzel text-xl">Campus stays and travel</h2>
            <p className="my-3">For accommodation or arrival enquiries, share your institution, expected group size, travel dates and accommodation needs with the organising team.</p>
            <Link href="/contact" className="underline">Contact Us</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
