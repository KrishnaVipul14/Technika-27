export type NavChild = {
  label: string;
  href: string;
  /** Optional one-liner shown under the label in the dropdown */
  description?: string;
};

/**
 * A route is either a plain link (`href`) or a dropdown (`children`).
 * Add, remove or reorder freely – desktop and mobile both render from this array.
 */
export type NavRoute = {
  label: string;
  href?: string;
  children?: NavChild[];
};

export const NAV_ROUTES: NavRoute[] = [
  { label: "Home", href: "/" },
  { label: "Marauder’s Map", href: "/marauders-map" },
  {
    label: "Registrations",
    children: [
      {
        label: "Event registry",
        href: "/events",
        description: "Competitions and shows",
      },
      {
        label: "Registration overview",
        href: "/registrations",
        description: "Alumni and event registration",
      },
    ],
  },
  {
    label: "Members",
    children: [
      {
        label: "Members directory",
        href: "/members",
        description: "Organisers and developers",
      },
      {
        label: "Core team",
        href: "/core",
        description: "The organising council",
      },
      {
        label: "Developers",
        href: "/devs",
        description: "The site crew",
      },
    ],
  },
  {
    label: "Alumni",
    href: "/alumni",
  },
  { label: "Contact Us", href: "/contact" },
];

/** Right-hand side buttons. Change the hrefs/labels here. */
export const NAV_ACTIONS = {
  commonRoom: { label: "Common Room", href: "/common-room" },
  signInHref: "/login?next=%2Fcommon-room",
  register: { label: "Create account", href: "/register" },
  /** Where the signed-in user's profile button goes */
  profileHref: "/dashboard",
};
