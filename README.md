# Technika ’27 · BIT Patna

Technika ’27 is BIT Patna’s festival website, built with Next.js 16, React 19, Tailwind CSS 4, and Supabase Auth. The site uses a Wizarding World theme with a scroll-driven castle sequence, a Sorting Hat account experience, and an interactive 3D common room.

## Run locally

Use Node.js 22.20.0, pinned in [`.nvmrc`](.nvmrc).

```bash
nvm use
npm ci
npm run dev
```

Open <http://localhost:3000>. To enable account features and contact submissions, create `.env.local` from [`.env.example`](.env.example) if it does not exist and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Set `NEXT_PUBLIC_API_URL` to the Technika backend for event registrations and alumni payments. Use the project’s publishable key. Public pages can build without Supabase credentials.

For a production preview, run `npm run build` followed by `npm start`.

## Pages and registration

| Routes | What they provide |
| --- | --- |
| `/`, `/timeline`, `/event-timeline` | Festival landing page and schedules |
| `/registrations`, `/events` | Registration hub and event signups |
| `/technical`, `/cultural`, `/esports` | Event track pages |
| `/delegate`, `/delegate-registration`, `/delegate-group-registration`, `/accommodation` | Visiting delegation and accommodation information |
| `/core`, `/devs` | Core committee and developers |
| `/alumni`, `/merchandise`, `/marauders-map` | Alumni registry, merchandise preview, and festival map |
| `/contact`, `/privacy-policy`, `/terms-conditions` | Contact form and public policies |
| `/register`, `/login`, `/reset-password` | Account creation, sign-in, and password recovery |
| `/dashboard`, `/common-room` | Verified member dashboard and 3D common room |

Verified BIT Patna student accounts and users with a confirmed alumni or delegate pass can register free from `/events`. BIT Patna students receive their festival passes offline through the college. The backend checks the verified roll-number email or confirmed pass before each signup. Confirmed events appear in the Dashboard and Common Room profile. The hackathon also links to Unstop.

The Events page loads eligibility and registered events together once per signed-in session on that page. Cards and event briefs share the result. Signup checks eligibility and saves the event in one database request, then the page updates the event in place.

The alumni page displays the payment status saved in Supabase. **Refresh payment status** checks Eventrr on demand and updates the page in place. **Continue to payment** reuses the booking and its existing link while the link is valid. Eventrr webhooks and backend reconciliation update the saved status.

For rollout, apply backend migrations `007_event_registrations.sql` and `008_optimize_event_eligibility.sql` and deploy the updated Technika backend. Set `NEXT_PUBLIC_API_URL` for the frontend deployment.

## Accounts and Supabase

- Enable email confirmation in Supabase Auth. Allow the local and deployed `/auth/callback` URLs in the project’s redirect settings. Use the final public origin for the production Site URL.
- The callback handles email confirmation and password recovery through a PKCE code or a token hash. It synchronizes the member profile after verification. Password recovery is restricted to `/reset-password` and signs the user out after the change.
- The Sorting Hat flow lives in the registration and sign-in experience. `/sorting` redirects to `/register`. The app reads the assigned house from `profiles.house`, with legacy Auth metadata as a fallback.
- Account features expect a Supabase `profiles` table with the member’s ID, name, college, phone, house, and BIT student flag. The contact form writes to `contact_submissions` through the Supabase browser client. Configure row-level policies in Supabase for the required profile operations and contact inserts.

## Content and assets

The site displays **8–10 January 2027** and **BIT Patna, Bihar**. Update the shared festival information in [`src/lib/festival.ts`](src/lib/festival.ts) when dates or venue details change. Event listings live in [`src/lib/events-data.ts`](src/lib/events-data.ts), and committee and developer information lives in [`src/lib/core-team.ts`](src/lib/core-team.ts) and [`src/lib/developers.ts`](src/lib/developers.ts).

The castle sequence uses separate desktop and mobile frame sources. Configure `NEXT_PUBLIC_CDN_BASE` or `NEXT_PUBLIC_CDN_BASE_MOBILE` to override the defaults in [`src/lib/config.ts`](src/lib/config.ts).

## Delegate portal and accommodation

`/delegate`, `/delegate-registration` and `/delegate-group-registration` (individual pass, group rooms) and `/accommodation` are fully built but show **coming soon** until switched on. BIT Patna students always see an offline-pass notice instead (`src/lib/entitlements.ts`).

Payments go through the backend (`NEXT_PUBLIC_API_URL`) and Eventrr:

- **Delegate pass:** ₹699 per person, no discounts. A group room is paid once by its captain for every member and holds at most 10 delegates.
- **Accommodation:** ₹1,499 per person for 3 nights with meals (as in 2K25). Not for BIT Patna students or paid alumni.

The prices shown here (`src/lib/delegate/config.ts`, `src/lib/accommodation.ts`) are display only; the backend charges the Eventrr ticket prices, so keep them in sync.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_DELEGATE_PORTAL=open` | Replace the delegate coming-soon pages with the live portal. |
| `NEXT_PUBLIC_ACCOMMODATION_PORTAL=open` | Replace the accommodation coming-soon page with booking. |
| `NEXT_PUBLIC_DELEGATE_API_URL` | Optional: a different backend for the delegate portal (defaults to `NEXT_PUBLIC_API_URL`). |
| `NEXT_PUBLIC_DELEGATE_API=mock` | Local testing only: an in-browser mock answers every delegate request (ignored in production builds). |

The committed `.env.development` opens both portals for `npm run dev` only. Production builds keep showing "coming soon" until the variables are set in Vercel. In mock mode, joining any unknown 15-character room code creates a demo room. Reset the mock with `localStorage.removeItem("technika27_delegate_mock")`.

Backend endpoints and rules: see the backend README (Delegate, Accommodation).

## Checks

```bash
npm test
npm run typecheck
```

`npm test` runs ESLint and the production build. `npm run typecheck` runs the TypeScript 7 native compiler. GitHub Actions runs lint, a production build, and a production dependency audit on pull requests and pushes to `main`, `latest-update`, `feat/**`, and `fix/**`.

## Deployment

Use the Next.js preset in Vercel and the Node.js 22 runtime. Set the Supabase variables for account and contact functionality and `NEXT_PUBLIC_SITE_URL` to the public production origin for canonical URLs and auth redirects. Configure the production callback in Supabase before testing sign-up and password recovery.

The site exposes `/sitemap.xml`, `/robots.txt`, and `/manifest.webmanifest`. Vercel previews are excluded from indexing. Set `GOOGLE_SITE_VERIFICATION` if you use Google Search Console.
