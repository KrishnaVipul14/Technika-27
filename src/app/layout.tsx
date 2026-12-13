import type { Metadata, Viewport } from "next";
import {
  Cinzel,
  Cinzel_Decorative,
  Grenze_Gotisch,
  IM_Fell_English,
  Plus_Jakarta_Sans,
  Spectral,
} from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { Experience } from "@/components/experience";
import { Footer } from "@/components/footer";
import PageTransition from "@/components/PageTransition";
import { SiteSchema } from "@/components/structured-data";
import {
  absoluteUrl,
  googleSiteVerification,
  indexable,
  siteDescription,
  siteName,
  siteUrl,
  socialImage,
} from "@/lib/seo";
import { HouseProvider } from "@/components/house-provider";
import { RegistrationArrivalProvider } from "@/components/registration-arrival";
import { AuthProvider } from "@/components/auth-provider";
import SmoothScroll from "@/components/SmoothScroll";
import { houseBootScript, themeAttributeForHouse } from "@/lib/houses";
import "lenis/dist/lenis.css";
import "./main.css";

import { TechnikaShell } from "@/components/dynamic-loading/shell";
import { DeferredEffects } from "@/components/deferred-effects";

const garamond = localFont({
  src: [
    {
      path: "../../public/fonts/garamond.woff2",
      weight: "400 800",
      style: "normal",
    },
    {
      path: "../../public/fonts/garamond-italic.woff2",
      weight: "400 800",
      style: "italic",
    },
  ],
  variable: "--font-garamond",
  display: "swap",
});
const handwriting = localFont({
  src: "../../public/fonts/caveat.woff2",
  variable: "--font-handwriting",
  display: "swap",
  weight: "400 700",
});
const harryP = localFont({
  src: "../../public/fonts/HarryP.woff2",
  variable: "--font-harryp",
  display: "swap",
  weight: "400",
});
const tasaOrbiter = localFont({
  src: "../../public/fonts/TASAOrbiter-Regular.woff2",
  variable: "--font-tasa-orbiter",
  display: "swap",
  weight: "400",
});
const legendary = localFont({
  src: "../../public/fonts/Legendary.woff2",
  variable: "--font-legendary",
  display: "swap",
  weight: "400",
});
const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cinzel",
  display: "swap",
});
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});
const cinzelDecorative = Cinzel_Decorative({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-cinzel-decorative",
  display: "swap",
});
const imFellEnglish = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-fell",
  display: "swap",
});
const spectral = Spectral({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-spectral",
  display: "swap",
});
const grenzeGotisch = Grenze_Gotisch({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-grenze",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Technika '27 | BIT Patna Techno-Cultural Festival",
    template: "%s | Technika '27",
  },
  description: siteDescription,
  applicationName: siteName,
  manifest: "/manifest.webmanifest",
  keywords: [
    "Technika 27",
    "Technika 2027",
    "BIT Patna fest",
    "BIT Patna techno-cultural festival",
    "college fest Bihar",
    "tech fest Patna",
    "hackathon Patna",
    "robotics festival Patna",
  ],
  authors: [{ name: "Technika — BIT Patna", url: absoluteUrl("/") }],
  creator: "Technika — BIT Patna",
  publisher: "Birla Institute of Technology, Patna",
  category: "education",
  classification: "Technology and cultural festival",
  referrer: "origin-when-cross-origin",
  formatDetection: { email: false, address: false, telephone: false },
  icons: {
    icon: [{ url: "/logos/technika-default.svg", type: "image/svg+xml" }],
    shortcut: [{ url: "/logos/technika-default.svg", type: "image/svg+xml" }],
    apple: [{ url: "/logos/technika-default.svg", type: "image/svg+xml" }],
  },
  alternates: { canonical: absoluteUrl("/") },
  robots: {
    index: indexable,
    follow: indexable,
    googleBot: {
      index: indexable,
      follow: indexable,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  verification: { google: googleSiteVerification },
  openGraph: {
    title: "Technika '27 | BIT Patna Techno-Cultural Festival",
    description: siteDescription,
    url: absoluteUrl("/"),
    type: "website",
    locale: "en_IN",
    siteName,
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
    title: "Technika '27 | BIT Patna Techno-Cultural Festival",
    description: siteDescription,
    images: [absoluteUrl(socialImage)],
  },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Keep the public shell static. The boot script restores the saved house
  // before hydration; authenticated profile data synchronizes client-side.
  const theme = "default" as const;

  return (
    <html
      lang="en"
      data-house={theme}
      data-theme={themeAttributeForHouse(theme)}
      className={`${garamond.variable} ${handwriting.variable} ${harryP.variable} ${tasaOrbiter.variable} ${legendary.variable} ${cinzel.variable} ${plusJakarta.variable} ${cinzelDecorative.variable} ${imFellEnglish.variable} ${spectral.variable} ${grenzeGotisch.variable}`}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="icon"
          href="/logos/technika-default.svg"
          type="image/svg+xml"
        />
        <link
          rel="apple-touch-icon"
          href="/logos/technika-default.svg"
          type="image/svg+xml"
        />
        <script
          id="restore-house-theme"
          dangerouslySetInnerHTML={{
            __html: houseBootScript(theme),
          }}
        />
      </head>
      <body className="theme-page transition-colors duration-500">
        <DeferredEffects />
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <SiteSchema />
        <Analytics />
        <HouseProvider initialHouse={theme}>
          <AuthProvider>
            <RegistrationArrivalProvider>
              <SmoothScroll>
                <Experience footer={<Footer />}>
                  <main id="main-content" tabIndex={-1}>
                    <TechnikaShell>{children}</TechnikaShell>
                    <PageTransition />
                  </main>
                </Experience>
              </SmoothScroll>
            </RegistrationArrivalProvider>
          </AuthProvider>
        </HouseProvider>
      </body>
    </html>
  );
}
