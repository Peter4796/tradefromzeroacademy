/**
 * Workspace navigation. `available` marks sections with working functionality in this phase. Other sections
 * show an honest placeholder and name the phase that will build them.
 */
export const WORKSPACE_NAV = [
  { href: "/dashboard", label: "Overview", available: true },
  { href: "/dashboard/accounts", label: "Trading accounts", available: true },
  { href: "/dashboard/journal", label: "Trading journal", available: false },
  { href: "/dashboard/trades", label: "Trade history", available: false },
  { href: "/dashboard/calendar", label: "Calendar", available: false },
  { href: "/dashboard/analytics", label: "Analytics", available: false },
  { href: "/dashboard/strategies", label: "Strategies", available: false },
  { href: "/dashboard/reviews", label: "Reviews", available: false },
  { href: "/dashboard/learning", label: "Learning", available: false },
  { href: "/dashboard/library", label: "Purchased library", available: false },
  { href: "/dashboard/settings", label: "Settings", available: true },
] as const;
