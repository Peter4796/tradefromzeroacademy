import { cn } from "@/lib/utils";

export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-8 lg:px-10", className)} {...props} />;
}

export function Section({
  className,
  tone = "default",
  ...props
}: React.HTMLAttributes<HTMLElement> & { tone?: "default" | "dark" | "paper" }) {
  return (
    <section
      className={cn(
        "py-16 sm:py-20 lg:py-24",
        tone === "dark" && "bg-navy-950 text-ivory-50",
        tone === "paper" && "bg-ivory-50",
        className,
      )}
      {...props}
    />
  );
}

export function Eyebrow({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn("text-xs font-semibold uppercase tracking-[0.16em] text-gold-700", className)}
      {...props}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  tone = "default",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  tone?: "default" | "dark";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <Eyebrow className={cn(tone === "dark" && "text-gold-500")}>{eyebrow}</Eyebrow>}
      <h2
        className={cn(
          "mt-3 font-serif text-3xl leading-tight sm:text-4xl",
          tone === "dark" ? "text-ivory-50" : "text-navy-950",
        )}
      >
        {title}
      </h2>
      {description && (
        <p className={cn("mt-4 text-base leading-relaxed sm:text-lg", tone === "dark" ? "text-navy-100" : "text-slate-500")}>
          {description}
        </p>
      )}
    </div>
  );
}
