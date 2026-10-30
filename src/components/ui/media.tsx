import Image from "next/image";
import { cn } from "@/lib/utils";

/** Cover image with an elegant typographic fallback when no image has been uploaded. */
export function CoverImage({
  src,
  alt,
  sizes,
  className,
  priority,
  fallbackLabel,
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  fallbackLabel?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden rounded-site bg-canvas-alt", className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]" />
      ) : (
        <div aria-hidden className="absolute inset-0 flex items-center justify-center p-6">
          <div className="absolute inset-3 rounded-site border border-line" />
          <span className="text-center font-serif text-lg italic text-muted/70">{fallbackLabel ?? ""}</span>
        </div>
      )}
    </div>
  );
}

/** Book cover: uses the uploaded image or renders a typeset cover from the title. */
export function BookCover({ src, title, author, sizes, className, priority }: { src?: string | null; title: string; author?: string | null; sizes: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-[2/3] overflow-hidden rounded-[3px] bg-ink shadow-[0_24px_50px_-24px_rgba(41,40,32,0.55)]", className)}>
      {src ? (
        <Image src={src} alt={`Cover of ${title}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div className="absolute inset-0 flex flex-col justify-between bg-[linear-gradient(160deg,var(--c-ink),color-mix(in_srgb,var(--c-ink)_80%,var(--c-accent)))] p-[9%] text-canvas">
          <span className="block h-px w-8 bg-accent" />
          <div>
            <p className="font-serif text-[clamp(1rem,2.2vw,1.6rem)] leading-tight">{title}</p>
            {author && <p className="mt-3 text-[0.6rem] uppercase tracking-[0.3em] text-canvas/70">{author}</p>}
          </div>
        </div>
      )}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent" />
    </div>
  );
}

export function Portrait({ src, name, sizes, className, priority }: { src?: string | null; name: string; sizes: string; className?: string; priority?: boolean }) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");
  return (
    <div className={cn("relative overflow-hidden rounded-site bg-canvas-alt", className)}>
      {src ? (
        <Image src={src} alt={`Portrait of ${name}`} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 flex items-center justify-center">
          <div className="absolute inset-4 rounded-site border border-line" />
          <span className="font-serif text-7xl italic text-accent/60">{initials}</span>
        </div>
      )}
    </div>
  );
}
