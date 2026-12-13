import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700 disabled:pointer-events-none disabled:opacity-50 whitespace-nowrap",
  {
    variants: {
      variant: {
        primary: "bg-navy-950 text-ivory-50 hover:bg-navy-800",
        gold: "bg-gold-500 text-navy-950 hover:bg-gold-700 hover:text-ivory-50",
        outline: "border border-navy-950/25 bg-transparent text-navy-950 hover:border-navy-950 hover:bg-ivory-200/60",
        onDark: "border border-ivory-50/30 text-ivory-50 hover:border-gold-500 hover:text-gold-500",
        ghost: "text-navy-950 hover:bg-ivory-200/70",
      },
      size: {
        sm: "h-9 px-3 text-sm",
        md: "h-11 px-5 text-sm sm:text-base",
        lg: "h-12 px-6 text-base",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonLinkProps = React.ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>;

export function ButtonLink({ className, variant, size, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
