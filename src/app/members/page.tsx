import Link from "next/link";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/members");

export default function MembersPage() {
  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/members" />
      <section className="shell inner-hero centered">
        <h1>Members</h1>
        <p>Meet the BIT Patna students who organise Technika ’27 and the developers who build its website and digital experiences.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link className="button button-gold" href="/core">Core team</Link>
          <Link className="button button-glass" href="/devs">Developers</Link>
        </div>
      </section>
    </div>
  );
}
