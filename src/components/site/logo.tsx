import { cn } from "@/lib/utils";

/** Wordmark: a monogram plus the two-line brand name. Typographic only, no imagery. */
export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <svg aria-hidden="true" width="34" height="34" viewBox="0 0 34 34" className="shrink-0">
        <rect x="0.5" y="0.5" width="33" height="33" rx="3" fill={inverse ? "#C6A15B" : "#0B1628"} />
        <path
          d="M7 24 L13 17 L18 20 L27 10"
          fill="none"
          stroke={inverse ? "#0B1628" : "#C6A15B"}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27" cy="10" r="2" fill={inverse ? "#0B1628" : "#F5F3EE"} />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={cn("font-serif text-[1.05rem] font-semibold tracking-tight", inverse ? "text-ivory-50" : "text-navy-950")}>
          Trading From Zero
        </span>
        <span className={cn("mt-1 text-[0.62rem] font-medium uppercase tracking-[0.2em]", inverse ? "text-gold-500" : "text-gold-700")}>
          Academy
        </span>
      </span>
    </span>
  );
}
