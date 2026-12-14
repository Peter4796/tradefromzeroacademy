/**
 * Central site configuration: brand facts, navigation and the route registry.
 *
 * The route registry drives the sitemap. A route marked "planned" is reachable
 * (it explains its status) but is excluded from search engines until it has
 * real, approved content.
 */

export const SITE = {
  name: "Trading From Zero Academy",
  shortName: "Trading From Zero",
  tagline: "Understand the market. Question the hype.",
  description:
    "Learn how financial markets actually work. Free trading education from beginner to advanced, a structured course, and a free trading journal for recording and analysing your trades.",
  url: "https://tradefromzeroacademy.com",
  supportEmail: "support@tradefromzeroacademy.com",
  contactEmail: "hello@tradefromzeroacademy.com",
  ebookPriceUsd: "5.00",
} as const;

export interface NavItem {
  label: string;
  href: string;
  description?: string;
}

export const PRIMARY_NAV: NavItem[] = [
  { label: "Free Academy", href: "/learn", description: "Free, structured market education" },
  { label: "Complete Course", href: "/course", description: "Beginner to advanced programme" },
  { label: "E-book", href: "/ebook", description: "The USD 5 digital guide" },
  { label: "Trading Journal", href: "/journal", description: "Free journal for every trader" },
];

export const SECONDARY_NAV: NavItem[] = [
  { label: "Start here", href: "/start-here" },
  { label: "Tools", href: "/tools" },
  { label: "Research", href: "/research" },
  { label: "Glossary", href: "/glossary" },
  { label: "Founder’s journey", href: "/journey" },
  { label: "About", href: "/about" },
];

export type RouteStatus = "live" | "planned";

export interface RouteEntry {
  path: string;
  title: string;
  status: RouteStatus;
}

/** Every public route. Only "live" routes are listed in the sitemap. */
export const PUBLIC_ROUTES: RouteEntry[] = [
  { path: "/", title: "Home", status: "live" },
  { path: "/learn", title: "Free Academy", status: "live" },
  { path: "/course", title: "Complete Course", status: "live" },
  { path: "/ebook", title: "E-book", status: "live" },
  { path: "/journal", title: "Trading Journal", status: "live" },
  { path: "/start-here", title: "Start here", status: "planned" },
  { path: "/tools", title: "Trading tools", status: "live" },
  { path: "/learn/pathways", title: "Learning pathways", status: "planned" },
  { path: "/research", title: "Research", status: "planned" },
  { path: "/journey", title: "Founder’s journey", status: "planned" },
  { path: "/glossary", title: "Glossary", status: "planned" },
  { path: "/about", title: "About", status: "live" },
  { path: "/contact", title: "Contact", status: "live" },
  { path: "/sign-in", title: "Sign in", status: "planned" },
  { path: "/sign-up", title: "Create account", status: "planned" },
  { path: "/privacy", title: "Privacy policy", status: "planned" },
  { path: "/terms", title: "Terms of service", status: "planned" },
  { path: "/risk-disclosure", title: "Risk disclosure", status: "live" },
];

export function sitemapRoutes(): string[] {
  return PUBLIC_ROUTES.filter((r) => r.status === "live").map((r) => r.path);
}
