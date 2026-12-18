/**
 * Workspace navigation. `available` marks sections with working functionality in this phase. Other sections
 * show an honest placeholder and name the phase that will build them.
 */
export const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Overview", available: true },
  { href: "/dashboard/accounts", label: "Trading accounts", available: true },
  { href: "/dashboard/journal", label: "Trading journal", available: true },
  { href: "/dashboard/trades", label: "Trade history", available: true },
  { href: "/dashboard/calendar", label: "Calendar", available: true },
  { href: "/dashboard/analytics", label: "Analytics", available: true },
  { href: "/dashboard/strategies", label: "Strategies", available: true },
  { href: "/dashboard/reviews", label: "Reviews", available: true },
  { href: "/dashboard/learning", label: "Learning", available: false },
  { href: "/dashboard/library", label: "Purchased library", available: false },
  { href: "/dashboard/settings", label: "Settings", available: true },
] as const;
