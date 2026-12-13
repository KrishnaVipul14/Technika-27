import Link from "next/link";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { CalendarButton } from "@/components/coming-soon";
import { events } from "@/lib/events-data";
import { festival, festivalDays } from "@/lib/festival";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/timeline");

export default function TimelinePage() {
  const timedEvents = events.filter((event) => event.time !== "TBD" || event.date !== "TBD");

  return (
    <div className="inner-page">
      <BreadcrumbsSchema path="/timeline" />
      <div className="shell pb-16">
        <header className="inner-hero centered">
          <h1>Festival Timeline</h1>
          <p>{festival.dateLabel} · {festival.location}</p>
          <CalendarButton />
        </header>
        <section className="mx-auto mt-8 max-w-3xl">
          <h2 className="mb-4 font-cinzel text-2xl">Programme overview</h2>
          <p className="mb-4">Session dates and times are to be announced.</p>
          <ul className="grid gap-5 sm:grid-cols-3">
            {festivalDays.map((day) => (
              <li key={day.date} className="rounded-lg border border-white/15 p-4">
                <p className="text-fg-brand">{day.date}</p>
                <h3 className="font-cinzel text-lg">{day.title}</h3>
                <p className="mt-2 text-sm">{day.preview}</p>
              </li>
            ))}
          </ul>
          <h2 className="mb-4 mt-10 font-cinzel text-2xl">Available event slots</h2>
          <ul className="divide-y divide-white/15">
            {timedEvents.map((event) => (
              <li key={event.id} className="py-3">
                <strong>{event.name}</strong>
                <p>{event.date === "TBD" ? "Date to be announced" : event.date} · {event.time === "TBD" ? "Time to be announced" : event.time} · {event.venue}</p>
              </li>
            ))}
          </ul>
          <Link href="/events" className="mt-6 inline-block underline">Browse all event briefs</Link>
        </section>
      </div>
    </div>
  );
}
