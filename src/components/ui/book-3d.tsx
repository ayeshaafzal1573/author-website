import { BookCover } from "@/components/ui/media";
import { cn } from "@/lib/utils";

/**
 * A 3D hardback whose cover swings open on the CSS variable --open (0 closed → 1 open).
 * Other knobs: --tilt (deg), --scale, --shift (how far the book slides so the spread stays centred).
 */
export function Book3D({
  src,
  title,
  author,
  inside,
  sizes,
  className,
  priority,
}: {
  src?: string | null;
  title: string;
  author?: string | null;
  inside?: string | null;
  sizes: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div className={cn("book3d", className)}>
      <div className="book3d__body">
        <div className="book3d__page" aria-hidden={!inside}>
          {inside ? (
            <div className="book3d__text">
              <p className="book3d__eyebrow">Chapter One</p>
              <p className="book3d__lines">{inside}</p>
              <p className="book3d__folio">— {title}</p>
            </div>
          ) : (
            <div className="book3d__rules" />
          )}
        </div>
        <div className="book3d__cover">
          <div className="book3d__front">
            <BookCover src={src} title={title} author={author} sizes={sizes} priority={priority} className="!aspect-auto h-full w-full !shadow-none" />
          </div>
          <div className="book3d__back" aria-hidden>
            <span className="book3d__ex">{author ? `ex libris · ${author}` : "ex libris"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
