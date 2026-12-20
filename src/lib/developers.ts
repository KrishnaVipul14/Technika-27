export type HouseKey = "gryffindor" | "hufflepuff" | "ravenclaw" | "slytherin";

/** Add a new kind here, then give it an icon in `SOCIAL_META` (developer-card.tsx). */
export type SocialKind =
  | "github"
  | "linkedin"
  | "instagram"
  | "portfolio"
  | "email"
  | "other";

export type DeveloperSocial = {
  kind: SocialKind;
  /** Full URL. For `email` you can pass the bare address, `mailto:` is added for you. */
  href: string;
};

export type Developer = {
  slug: string;
  name: string;
  /** Path inside /public, e.g. "/images/devs/virat.webp". An initials avatar shows if it is missing or fails to load. */
  photo?: string;
  /** What they built on the site: "Frontend", "Backend", "UI/UX", "DevOps"... Each one becomes a tag and a commit line. */
  contribution: string[];
  branch: string;
  /** Free text, e.g. "3rd Year" or "Batch of 2026". */
  year: string;
  /** Optional. Colours that one card with their house palette instead of the site's current house. */
  house?: HouseKey;
  /** Optional. Typed out on the back of the card. */
  bio?: string;
  /** Any mix, any order. Only the ones a person has are shown. */
  socials: DeveloperSocial[];
};

export type HelperContributor = {
  slug: string;
  name: string;
  branch: string;
  year: string;
  house?: HouseKey;
  rollNo?: string;
  email: string;
  socials?: DeveloperSocial[];
};

export const helpers: HelperContributor[] = [
  {
    slug: "vipul-krishna-pandey",
    name: "Vipul Krishna Pandey",
    branch: "CSE",
    year: "1st Year",
    house: "gryffindor",
    email: "btech15202.26@bitmesra.ac.in",
  },
  {
    slug: "mohan-sharma",
    name: "Mohan Sharma",
    branch: "EEE",
    year: "1st Year",
    house: "ravenclaw",
    rollNo: "BTECH/15200/26",
    email: "mohanrajauria@gmail.com",
    socials: [
      { kind: "github", href: "https://github.com/algospider" },
      { kind: "instagram", href: "https://www.instagram.com/mohan.hex" },
    ],
  },
];

/* ───────────────────────────────────────────────────────────────
 * PLACEHOLDER DATA. Replace with the real team.
 * ─────────────────────────────────────────────────────────────── */
export const developers: Developer[] = [
  {
    slug: "aayush-arya",
    name: "Aayush Arya",
    photo: "https://i.ibb.co/xcQkK7J/Aayush-Arya.jpg",
    contribution: ["Full Stack"],
    branch: "ECE",
    year: "3rd Year",
    house: "gryffindor",
    bio: "Curious builder who works across the stack, with interest in clean interfaces, smart app development, and creative automation.",
    socials: [
      { kind: "portfolio", href: "https://work.aayusharya.tech/" },
      { kind: "github", href: "https://github.com/aayusharyaiam/" },
      { kind: "linkedin", href: "https://www.linkedin.com/in/aayusharyaiam/" },
      { kind: "instagram", href: "https://www.instagram.com/aayusharya_i_am/" },
    ],
  },
  {
    slug: "krish-agarwal",
    name: "Krish Agarwal",
    photo: "https://i.ibb.co/jk3jqXLs/Krish-Agarwal.jpg",
    contribution: ["Backend Engineer"],
    branch: "CSE",
    year: "3rd Year",
    house: "ravenclaw",
    bio: "Expertise in working with scalable backend systems as well as full stack web apps and mobile apps.",
    socials: [
      { kind: "portfolio", href: "https://www.ikrish.dev/" },
      { kind: "github", href: "https://github.com/ikrishagarwal/" },
      { kind: "linkedin", href: "https://www.linkedin.com/in/ikrishagarwal/" },
      {
        kind: "instagram",
        href: "https://www.instagram.com/coffee.to.code.machine/",
      },
    ],
  },
  {
    slug: "virxt-19",
    name: "Virat",
    photo: "/images/devs/virat.webp",
    contribution: ["Frontend", "Animations", "UI/UX", "Backend"],
    branch: "AI&ML",
    year: "2nd Year",
    house: "hufflepuff",
    bio: "Turns Figma spells into pixel-perfect React. Believes 60fps is the minimum.",
    socials: [
      { kind: "github", href: "https://github.com/Virxt-18" },
      {
        kind: "linkedin",
        href: "https://www.linkedin.com/in/virat-m-62a710390/",
      },
      { kind: "instagram", href: "https://instagram.com/vir_x_t" },
      { kind: "email", href: "demonvirat1980@gmail.com" },
    ],
  },
  {
    slug: "kk-jha",
    name: "Krishankant Jha",
    photo: "/images/devs/kk-jha-2.webp",
    contribution: ["Backend", "Database", "Frontend"],
    branch: "CSE",
    year: "2nd Year",
    house: "slytherin",
    bio: "Keeps every request, row and rate limit in line. Sleeps well because of migrations.",
    socials: [
      { kind: "github", href: "https://github.com/KK301-DEBUG" },
      {
        kind: "linkedin",
        href: "https://www.linkedin.com/in/krishankant-jha-kk00001?utm_source=share_via&utm_content=profile&utm_medium=member_android",
      },
      {
        kind: "instagram",
        href: "https://www.instagram.com/thek.krisshhh?jplx=ZDNlZDc0MzIxNw==",
      },
    ],
  },
  {
    slug: "aditya-shrivastava",
    name: "Aditya Shrivastava",
    photo: "https://i.ibb.co/tj7r2Hd/Aditya-shrivastava.jpg",
    contribution: ["QA", "Design System"],
    branch: "CSE",
    year: "2nd Year",
    house: "hufflepuff",
    bio: "Draws the castle before anyone writes a line of code, then argues about the spacing.",
    socials: [
      { kind: "github", href: "https://github.com/adiiii-28" },
      {
        kind: "linkedin",
        href: "https://www.linkedin.com/in/aditya-shrivastava-684761383/",
      },
      {
        kind: "instagram",
        href: "https://www.instagram.com/aditya_shrivastava_21_/",
      },
    ],
  },
];
