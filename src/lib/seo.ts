import type { Metadata } from "next";

export const siteName = "Technika '27";
export const siteDescription =
  "Technika '27 is the techno-cultural festival of Birla Institute of Technology, Patna — where technology, creativity, and extraordinary possibilities meet.";
export const socialImage = "/images/social-card.jpg";
export const googleSiteVerification =
  process.env.GOOGLE_SITE_VERIFICATION ||
  "o2R9wl2JjVxm9frnLSPwNKWtry-DVPyp9IsaI4pdgjU";

function normalizeOrigin(value?: string) {
  if (!value) return undefined;
  try {
    return new URL(value.startsWith("http") ? value : `https://${value}`)
      .origin;
  } catch {
    return undefined;
  }
}

export const siteUrl =
  normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
  normalizeOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeOrigin(process.env.VERCEL_URL) ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:3000"
    : "https://technika.bitmesra.ac.in");
export const indexable =
  process.env.NODE_ENV === "production" &&
  process.env.VERCEL_ENV !== "preview" &&
  !siteUrl.includes("localhost");

export function absoluteUrl(path = "/") {
  return new URL(path, siteUrl).toString();
}

export const pageSeo = {
  "/": {
    title: "Technika '27 | BIT Patna Techno-Cultural Festival",
    description:
      "Discover Technika '27, BIT Patna's techno-cultural festival where robotics, hackathons, creative challenges, and extraordinary ideas meet a little magic.",
    label: "Home",
  },
  "/marauders-map": {
    title: "The Marauder's Map — Technika '27 Event Explorer",
    description:
      "Explore Technika '27 events on an illustrative Marauder's Map. Search the event directory, save your quests, and follow official campus routes when venue data is confirmed.",
    label: "Marauder's Map",
  },
  "/events": {
    title: "Triwizard Event Registry — Technika '27",
    description:
      "Explore 38 official Technika '27 competitions across Technical, Cultural, and Fun & Esports arenas at BIT Patna.",
    label: "Events",
  },
  "/core": {
    title: "Organising Council — Technika '27",
    description:
      "Meet the organising council and event leads for Technika '27.",
    label: "Core Team",
  },
  "/devs": {
    title: "Web Sorcerers — Technika '27",
    description:
      "Meet the developers behind the Technika '27 website.",
    label: "Developers",
  },
  "/timeline": {
    title: "Programme Timeline — Technika '27",
    description:
      "Explore the 15–17 January 2027 festival programme and available event slots at BIT Patna.",
    label: "Timeline",
  },
  "/registrations": {
    title: "Technika '27 Registrations | BIT Patna",
    description:
      "Explore alumni registration details and browse the Technika '27 event registry at BIT Patna.",
    label: "Registrations",
  },
  "/accommodation": {
    title: "Guest Quarters — Technika '27",
    description:
      "Official Technika '27 accommodation details for visiting delegates and participants at BIT Patna.",
    label: "Accommodation",
  },
  "/delegate": {
    title: "Technika '27 College Delegates | BIT Patna",
    description:
      "Bring your college contingent to Technika '27 at BIT Patna. Find delegate updates about inter-college participation, passes, accommodation, and campus access.",
    label: "Delegate",
  },
  "/delegate-registration": {
    title: "Delegate Registration — Technika '27",
    description:
      "Register as an individual delegate for Technika '27 at BIT Patna and get your festival pass.",
    label: "Delegate Registration",
  },
  "/delegate-group-registration": {
    title: "Group Delegate Registration — Technika '27",
    description:
      "Bring your college contingent to Technika '27 at BIT Patna: create a room, invite your team, and pay for every pass at once.",
    label: "Group Registration",
  },
  "/alumni": {
    title: "Technika '27 Alumni & Memories | BIT Patna",
    description:
      "Explore the Technika '27 alumni reunion at BIT Patna and memories from earlier editions.",
    label: "Alumni",
  },
  "/merchandise": {
    title: "Quartermaster's Trunk — Technika '27 Merchandise | BIT Patna",
    description:
      "Order official Technika '27 and BIT Mesra merchandise — jackets, t-shirts, and combo bundles from the Technika '27 Provisioners.",
    label: "Merchandise",
  },
  "/contact": {
    title: "Technika '27 Contact & Campus | BIT Patna",
    description:
      "Find BIT Patna campus directions and official enquiry updates for Technika '27 participants, college delegates, alumni, and festival partners.",
    label: "Contact",
  },
  "/cancellation-refund-policy": {
    title: "Cancellation & Refund Policy — Technika '27",
    description: "Read the Technika ’27 cancellation policy and get help with duplicate charges or failed payment debits.",
    label: "Cancellation & Refund Policy",
  },
  "/privacy-policy": {
    title: "Privacy Policy",
    description:
      "Read the Technika 2K27 privacy policy for website, account, contact, and analytics data.",
    label: "Privacy Policy",
  },
  "/terms-conditions": {
    title: "Terms & Conditions",
    description:
      "Read the Technika '27 terms and conditions for festival participation, website usage, and code of conduct.",
    label: "Terms & Conditions",
  },
} as const;

export type SitePath = keyof typeof pageSeo;

export function createPageMetadata(path: SitePath): Metadata {
  const page = pageSeo[path];
  const url = absoluteUrl(path);
  return {
    title: { absolute: page.title },
    description: page.description,
    alternates: { canonical: url },
    openGraph: {
      title: page.title,
      description: page.description,
      url,
      siteName,
      type: "website",
      locale: "en_IN",
      images: [
        {
          url: absoluteUrl(socialImage),
          width: 1200,
          height: 630,
          alt: "Technika '27 — BIT Patna techno-cultural festival",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [absoluteUrl(socialImage)],
    },
    robots: indexable
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : { index: false, follow: false },
  };
}

export function createPrivateMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: absoluteUrl(path) },
    robots: { index: false, follow: false },
  };
}

export function breadcrumbSchema(path: SitePath) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: siteName,
        item: absoluteUrl("/"),
      },
      ...(path === "/"
        ? []
        : [
            {
              "@type": "ListItem",
              position: 2,
              name: pageSeo[path].label,
              item: absoluteUrl(path),
            },
          ]),
    ],
  };
}
