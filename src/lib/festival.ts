import { events } from "@/lib/events-data";

export const festival = {
  name: "Technika '27",
  dateLabel: "15–17 January 2027",
  start: "2027-01-15T09:00:00+05:30",
  end: "2027-01-17",
  calendarEnd: "2027-01-18",
  location: "BIT Patna, Bihar",
};

export const festivalStats = {
  events: String(events.length),
  participants: "2,000+",
  colleges: "30+",
};

export const festivalDays = [
  { date: "15 January", title: "The Opening", preview: "Inauguration, flagship hackathon and exhibitions." },
  { date: "16 January", title: "The Arena", preview: "Robotics, coding, esports and performances." },
  { date: "17 January", title: "The Finale", preview: "Final demos, prize distribution and the closing show." },
];

export type NavigationItem = {
  label: string;
  href: string;
  dropdown?: boolean;
  authOnly?: boolean;
  children?: Array<{ label: string; href: string }>;
};

export const navigation: NavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "Dashboard", href: "/dashboard", authOnly: true },
  { label: "Marauder's Map", href: "/marauders-map" },
  {
    label: "Registrations",
    href: "/registrations",
    dropdown: true,
    children: [
      { label: "Event registry", href: "/events" },
      { label: "Merchandise", href: "/merchandise" },
      { label: "Accommodation", href: "/accommodation" },
    ],
  },
  {
    label: "Members",
    href: "/core",
    dropdown: true,
    children: [
      { label: "Core team", href: "/core" },
      { label: "Developers", href: "/devs" },
    ],
  },
  { label: "Delegate", href: "/delegate" },
  {
    label: "Alumni",
    href: "/alumni",
    dropdown: true,
    children: [{ label: "Alumni registration", href: "/alumni" }],
  },
  { label: "Contact", href: "/contact" },
];

export const houses = [
  {
    name: "Gryffindor",
    theme: "gryffindor",
    title: "Dare to build.",
    track: "Robotics & Hardware",
    rune: "G",
    description:
      "For the brave makers, machine architects, and fearless competitors of the arena.",
  },
  {
    name: "Ravenclaw",
    theme: "ravenclaw",
    title: "Think beyond.",
    track: "AI & Algorithms",
    rune: "R",
    description:
      "For curious minds who turn clever ideas into extraordinary possibilities.",
  },
  {
    name: "Slytherin",
    theme: "slytherin",
    title: "Rewrite the rules.",
    track: "Cybersecurity & Web3",
    rune: "S",
    description:
      "For ambitious strategists, digital defenders, and masters of the unexpected.",
  },
  {
    name: "Hufflepuff",
    theme: "hufflepuff",
    title: "Make it matter.",
    track: "Design & Culture",
    rune: "H",
    description:
      "For the creative collaborators who bring people, purpose, and magic together.",
  },
];

export const orderMembers = [
  {
    title: "Supreme Mugwump",
    role: "The Chief Convener",
    category: "High Council",
    image: 1,
  },
  {
    title: "Chief Sorcerer",
    role: "Web & Systems",
    category: "Web Sorcerers",
    image: 2,
  },
  {
    title: "Grand Auror",
    role: "Security & Logistics",
    category: "Grand Aurors",
    image: 3,
  },
  {
    title: "Master of Potions",
    role: "Sponsorship & Treasury",
    category: "High Council",
    image: 4,
  },
  {
    title: "Keeper of Keys",
    role: "Events & Experiences",
    category: "Grand Aurors",
    image: 5,
  },
  {
    title: "Grand Diviner",
    role: "Design & Visual Sorcery",
    category: "Web Sorcerers",
    image: 6,
  },
  {
    title: "Owlery Dispatcher",
    role: "Media & Outreach",
    category: "High Council",
    image: 7,
  },
  {
    title: "Faculty Sentinel",
    role: "Our Faculty Mentors",
    category: "Faculty Sentinels",
    image: 8,
  },
];
