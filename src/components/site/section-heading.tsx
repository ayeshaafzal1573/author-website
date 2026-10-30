import Link from "next/link";
import { ArrowRight } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

export function SectionHeading({ eyebrow, title, subtitle, link, align = "left", className }: { eyebrow?: string; title?: string; subtitle?: string; link?: { label: string; href: string }; align?: "left" | "center"; className?: string }) {
  return (
    <div className={cn("mb-12 flex flex-col gap-6 md:mb-16", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div className={cn(align === "center" && "max-w-2xl")}>
        {eyebrow && <p className="eyebrow mb-4">{eyebrow}</p>}
        {title && <h2 className="display-lg">{title}</h2>}
        {subtitle && <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {link && (
        <Link href={link.href} className="group inline-flex shrink-0 items-center gap-2 text-[0.75rem] uppercase tracking-[0.18em] text-ink hover:text-accent">
          {link.label}
          <span className="transition-transform duration-300 group-hover:translate-x-1">
            <ArrowRight />
          </span>
        </Link>
      )}
    </div>
  );
}
