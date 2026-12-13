import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium tracking-wide", {
  variants: {
    tone: {
      neutral: "bg-ivory-200 text-navy-900",
      gold: "bg-gold-100 text-gold-700",
      dark: "bg-navy-800 text-navy-100",
      positive: "bg-positive-bg text-positive",
      negative: "bg-negative-bg text-negative",
      caution: "bg-caution-bg text-caution",
      demo: "border border-dashed border-gold-700/60 bg-transparent text-gold-700",
    },
  },
  defaultVariants: { tone: "neutral" },
});

export function Badge({
  className,
  tone,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
