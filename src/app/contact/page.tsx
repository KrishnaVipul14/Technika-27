import { festivalContact } from "@/lib/festival-contact";
import Link from "next/link";
import {
  ArrowUpRight,
  Bird,
  Compass,
  MapPin,
  Shield,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { createPageMetadata } from "@/lib/seo";
import { BreadcrumbsSchema } from "@/components/structured-data";
import { BackLink } from "@/components/coming-soon";
import { ContactForm } from "@/components/contact-form";
import { Ink, Rise, Sheet, Stage } from "@/components/Ink";

export const metadata = createPageMetadata("/contact");

const HAND = "font-[family-name:var(--font-hand)]";
const SOFT = "text-[#d9c9a3]/80";
const BTN =
  "inline-flex items-center gap-2 rounded-full border border-[color:var(--gold-soft)] px-5 py-2.5 text-sm transition-colors hover:border-[color:var(--gold)] hover:bg-white/5";

const CONTACT_DESKS = [
  {
    track: "Competitions & Trials",
    title: "Event Registry",
    subtitle: "Technical · Cultural · Arena",
    description:
      "Explore all competition briefs, eligibility guidelines, and trial rules before casting your name.",
    href: "/events",
    cta: "Browse events",
    Icon: Trophy,
  },
  {
    track: "Visiting Contingents",
    title: "Delegate Enclave",
    subtitle: "Outstation Colleges",
    description:
      "Arriving with a college contingent? Check delegation guidelines and guest accommodation arrangements.",
    href: "/delegate",
    cta: "Delegate desk",
    Icon: Users,
  },
  {
    track: "Organising Order",
    title: "Core Council",
    subtitle: "Leadership & Leads",
    description:
      "Meet the coordinators, domain heads, and council members orchestrating Technika ’27 at BIT Patna.",
    href: "/core",
    cta: "Meet the council",
    Icon: Shield,
  },
] as const;

const DISPATCH_FAQS = [
  {
    q: "How does the Owlery dispatch work?",
    a: "Every enquiry submitted through the parchment form above goes directly to the Technika ’27 ledger so our coordinators can reply to your email address.",
  },
  {
    q: "What should college delegations include in their message?",
    a: "Share your institution name, approximate contingent count, preferred event tracks, and whether your delegation requires campus stay assistance.",
  },
  {
    q: "Can partners and sponsors reach out here?",
    a: "Yes — select Partnership & Sponsorship in the category list above with a brief note about your organisation or proposal.",
  },
  {
    q: "Where is the BIT Patna campus located?",
    a: "Birla Institute of Technology, Patna Campus sits adjacent to Jay Prakash Narayan International Airport in Patna, Bihar (800014).",
  },
] as const;

export default function ContactPage() {
  return (
    <Stage>
      <BreadcrumbsSchema path="/contact" />

      {/* Hero */}
      <header className="mx-auto max-w-3xl px-5 pb-10 pt-24 text-center sm:pt-32">
        <Ink
          as="h1"
          className={`${HAND} text-5xl leading-[1.05] [text-shadow:0_0_28px_var(--glow)] sm:text-7xl`}
        >
          Some messages deserve a little magic.
        </Ink>
        <Ink
          as="p"
          delay={0.6}
          className={`mx-auto mt-6 max-w-xl text-base sm:text-lg ${SOFT}`}
        >
          Questions about participation, college delegates, partnerships, or
          visiting BIT Patna? Use the form below to send us your enquiry.
        </Ink>
        <Rise delay={1.2} className="mt-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-[color:var(--gold-soft)] px-4 py-1.5 text-sm">
            <i className="h-2 w-2 animate-pulse rounded-full bg-[color:var(--gold)]" />
            Owlery open · Direct council dispatch
          </span>
        </Rise>
      </header>

     
<section className="mx-auto mb-8 max-w-2xl px-5" aria-labelledby="contact-details">
  <h2 id="contact-details" className={`${HAND} mb-3 text-4xl`}>
    Contact Us
  </h2>

  <div className="overflow-hidden rounded-xl border border-white/15 bg-white/[0.03]">
    <div className="border-b border-white/10 px-4 py-3">
      <a className="text-sm font-medium underline underline-offset-4 decoration-white/40 hover:decoration-white" href={`mailto:${festivalContact.email}`}>
        {festivalContact.email}
      </a>
    </div>

    <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.supportName} <span className="text-xs font-normal opacity-50">/ Support</span></p>
        <a className="block break-all text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={`mailto:${festivalContact.supportEmail}`}>{festivalContact.supportEmail}</a>
        {/* <a className="mt-1 block text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.supportPhoneHref}>{festivalContact.supportPhone}</a> */}
      </div>

      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.merchantName} <span className="text-xs font-normal opacity-50">/ Support</span></p>
        <a className="break-all text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={`mailto:${festivalContact.merchantEmail}`}>{festivalContact.merchantEmail}</a>
      </div>

      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.eventleadName} <span className="text-xs font-normal opacity-50">/ Event Lead</span></p>
        <a className="text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.eventleadPhoneHref}>{festivalContact.eventleadPhone}</a>
      </div>

      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.eventlead2Name} <span className="text-xs font-normal opacity-50">/ Event Lead</span></p>
        <a className="text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.eventlead2PhoneHref}>{festivalContact.eventlead2Phone}</a>
      </div>

      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.culturalleadName} <span className="text-xs font-normal opacity-50">/ Cultural Lead</span></p>
        <a className="text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.culturalleadPhoneHref}>{festivalContact.culturalleadPhone}</a>
      </div>

      <div className="border-b border-white/10 p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.techleadName} <span className="text-xs font-normal opacity-50">/ Tech Lead</span></p>
        <a className="text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.techleadPhoneHref}>{festivalContact.techleadPhone}</a>
      </div>

      <div className="p-4">
        <p className="mb-1 text-sm font-semibold">{festivalContact.publicityleadName} <span className="text-xs font-normal opacity-50">/ Publicity Lead</span></p>
        <a className="text-xs opacity-75 underline underline-offset-4 hover:opacity-100" href={festivalContact.publicityleadPhoneHref}>{festivalContact.publicityleadPhone}</a>
      </div>
    </div>
  </div>
</section>


      {/* Form on parchment */}
      <section className="mx-auto max-w-2xl px-4 sm:px-6">
        <Sheet className="p-6 text-[#eadbc0] sm:p-10">
          <ContactForm />
        </Sheet>
      </section>

      {/* Owl letter */}
      <section className="mx-auto mt-16 max-w-2xl px-4 sm:mt-24 sm:px-6">
        <Sheet className="p-6 text-[#eadbc0] sm:p-10 md:-rotate-[0.6deg]">
          <Bird
            aria-hidden
            size={72}
            strokeWidth={0.8}
            className="absolute right-5 top-5 text-[#f0dfc2] opacity-25 sm:right-8 sm:top-8"
          />
          <Ink
            as="h2"
            className={`${HAND} text-4xl text-[#faf2e1] sm:text-5xl`}
          >
            Dear future wizard,
          </Ink>
          <Ink
            as="p"
            delay={0.4}
            className={`${HAND} mt-4 text-2xl leading-snug text-[#eadbc0] sm:text-[1.7rem]`}
          >
            Our owlery is now open! Use the form above to send us your enquiry,
            and we’ll get back to you as soon as possible.
          </Ink>
          <Ink
            as="p"
            delay={1}
            className={`${HAND} mt-3 text-2xl leading-snug text-[#eadbc0] sm:text-[1.7rem]`}
          >
            Whether you’re looking for a place in the tournament, planning your
            college’s grand arrival, or dreaming of a partnership — we can’t
            wait to hear from you.
          </Ink>
          <div className="mt-8 flex items-end justify-between gap-4">
            <Ink
              as="p"
              delay={1.9}
              className={`${HAND} text-2xl leading-tight text-[#faf2e1]`}
            >
              Until the gates open, The Order of Technika
            </Ink>
            <div
              aria-hidden
              className={`${HAND} grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#8e2422,#3a0709_80%)] text-xl text-[#f4dcc0] shadow-[0_3px_8px_rgba(0,0,0,.5),inset_0_-3px_6px_rgba(0,0,0,.35)]`}
            >
              T’27
            </div>
          </div>
          <div className="mt-6 [&_a]:!text-[#f2ddb8] hover:[&_a]:!text-white">
            <BackLink />
          </div>
        </Sheet>
      </section>

      {/* Desks */}
      <section
        className="mx-auto mt-20 max-w-5xl px-4 sm:mt-28 sm:px-6"
        aria-labelledby="desks-heading"
      >
        <Ink as="h2" className={`${HAND} text-4xl sm:text-5xl`}>
          Need a faster route?
        </Ink>
        <Ink as="p" delay={0.3} className={`mt-2 max-w-lg ${SOFT}`}>
          Step directly into our event registry, contingent portal, or
          organising council roster.
        </Ink>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {CONTACT_DESKS.map(
            ({ track, title, subtitle, description, href, cta, Icon }, i) => (
              <Rise key={href} delay={i * 0.08}>
                <Link
                  href={href}
                  className="group block h-full rounded-xl border border-[color:var(--gold-soft)] bg-white/[0.03] p-5 transition duration-300 hover:-translate-y-1 hover:border-[color:var(--gold)] hover:bg-white/[0.06] sm:p-6"
                >
                  <Icon
                    size={22}
                    strokeWidth={1.3}
                    className="text-[color:var(--gold)]"
                  />
                  <p className="mt-4 text-xs text-[color:var(--gold)]">
                    {track}
                  </p>
                  <h3 className={`${HAND} mt-1 text-3xl leading-none`}>
                    {title}
                  </h3>
                  <p className={`mt-1 text-sm ${SOFT}`}>{subtitle}</p>
                  <p className={`mt-3 text-sm leading-relaxed ${SOFT}`}>
                    {description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm text-[color:var(--gold)]">
                    {cta}
                    <ArrowUpRight
                      size={14}
                      className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </span>
                </Link>
              </Rise>
            ),
          )}
        </div>
      </section>

      {/* Location */}
      <section className="mx-auto mt-20 max-w-5xl px-4 sm:mt-28 sm:px-6">
        <Rise className="flex flex-col gap-6 border-y border-[color:var(--gold-soft)] py-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5">
            <Compass
              size={48}
              strokeWidth={0.8}
              className="shrink-0 text-[color:var(--gold)]"
            />
            <div>
              <h2 className={`${HAND} text-3xl sm:text-4xl`}>
                The grand sanctum of BIT Patna.
              </h2>
              <p className={`mt-2 flex gap-2 text-sm leading-relaxed ${SOFT}`}>
                <MapPin size={14} className="mt-1 shrink-0" />
                <span>
                  {festivalContact.address}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link className={BTN} href="/marauders-map">
              <Sparkles size={14} /> Marauder’s Map
            </Link>
            <a
              className={BTN}
              href="https://www.google.com/maps/search/?api=1&query=Birla+Institute+of+Technology+Patna"
              target="_blank"
              rel="noreferrer"
            >
              Find the campus <ArrowUpRight size={15} />
            </a>
          </div>
        </Rise>
      </section>

      {/* FAQ: answers are written out when opened */}
      <section
        className="mx-auto mt-20 max-w-3xl px-4 pb-28 sm:mt-28 sm:px-6"
        aria-labelledby="contact-faq-heading"
      >
        <Ink as="h2" className={`${HAND} text-4xl sm:text-5xl`}>
          Answers before sending your owl.
        </Ink>
        <div className="mt-6">
          {DISPATCH_FAQS.map((item) => (
            <details
              key={item.q}
              className="border-b border-[color:var(--gold-soft)] py-4"
            >
              <summary
                className={`${HAND} cursor-pointer list-none text-2xl marker:hidden hover:text-[color:var(--gold)] [&::-webkit-details-marker]:hidden`}
              >
                {item.q}
              </summary>
              <Ink as="p" className={`mt-2 leading-relaxed ${SOFT}`}>
                {item.a}
              </Ink>
            </details>
          ))}
        </div>
      </section>
    </Stage>
  );
}
