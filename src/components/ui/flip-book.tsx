"use client";

import { useCallback, useEffect, useState } from "react";
import { BookCover } from "@/components/ui/media";
import { cn } from "@/lib/utils";

export type FlipBookProps = {
  title: string;
  subtitle?: string | null;
  author?: string | null;
  publisher?: string | null;
  cover?: string | null;
  /** Preview text; pages are separated by blank lines. *word* renders in italics. */
  text?: string | null;
  /** Rendered on the final page, under the stack of leaves (e.g. Add to cart). */
  endPage?: React.ReactNode;
  /** "interactive": click / keys turn pages. "scroll": a parent sets --flip from scroll position. */
  mode?: "interactive" | "scroll";
  className?: string;
  priority?: boolean;
};

function inline(text: string) {
  return text.split(/(\*[^*]+\*)/g).map((part, i) => (part.startsWith("*") && part.endsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part));
}

type Face = { kind: "cover" } | { kind: "endpaper" } | { kind: "title" } | { kind: "text"; body: string; number: number; first: boolean } | { kind: "blank" };

function buildSheets(text: string | null | undefined): Array<{ front: Face; back: Face }> {
  const chunks = (text || "")
    .split(/\n\s*\n/)
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 12);
  const pages: Face[] = [{ kind: "title" }, ...chunks.map((body, i) => ({ kind: "text" as const, body, number: i + 1, first: i === 0 }))];
  if (pages.length % 2) pages.push({ kind: "blank" });
  const sheets: Array<{ front: Face; back: Face }> = [{ front: { kind: "cover" }, back: { kind: "endpaper" } }];
  for (let i = 0; i < pages.length; i += 2) sheets.push({ front: pages[i], back: pages[i + 1] });
  return sheets;
}

export function FlipBook({ title, subtitle, author, publisher, cover, text, endPage, mode = "interactive", className, priority }: FlipBookProps) {
  const sheets = buildSheets(text);
  const total = sheets.length;
  const [turned, setTurned] = useState(0);
  const interactive = mode === "interactive";

  const go = useCallback((n: number) => setTurned(Math.max(0, Math.min(total, n))), [total]);

  useEffect(() => {
    if (!interactive) return;
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (!(e.target as HTMLElement)?.closest?.("[data-flipbook]") && document.activeElement?.closest("[data-flipbook]") == null) return;
      if (e.key === "ArrowRight") go(turned + 1);
      if (e.key === "ArrowLeft") go(turned - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [interactive, turned, go]);

  const renderFace = (face: Face) => {
    switch (face.kind) {
      case "cover":
        return <BookCover src={cover} title={title} author={author} sizes="(min-width: 1024px) 380px, 46vw" priority={priority} className="!aspect-auto h-full w-full !shadow-none" />;
      case "endpaper":
        return (
          <div className="flipbook__endpaper">
            <span>{author ? `ex libris · ${author}` : "ex libris"}</span>
          </div>
        );
      case "title":
        return (
          <div className="flipbook__titlepage">
            <span className="flipbook__ornament">✦</span>
            <p className="flipbook__title">{title}</p>
            {subtitle && <p className="flipbook__subtitle">{subtitle}</p>}
            {author && <p className="flipbook__author">{author}</p>}
            {publisher && <p className="flipbook__publisher">{publisher}</p>}
          </div>
        );
      case "text":
        return (
          <div className="flipbook__textpage">
            <p className="flipbook__runninghead">{title}</p>
            <div className={cn("flipbook__body", face.first && "flipbook__body--first")}>
              {face.first && <p className="flipbook__chapter">Chapter One</p>}
              <p>{inline(face.body)}</p>
            </div>
            <p className="flipbook__folio">{face.number}</p>
          </div>
        );
      case "blank":
        return (
          <div className="flipbook__blank">
            <span>✦</span>
          </div>
        );
    }
  };

  const label = turned === 0 ? "Closed — click the cover to open" : turned >= total ? "End of preview" : `Page ${turned * 2 - 1}–${turned * 2} of the preview`;

  return (
    <div data-flipbook="" className={cn("flipbook", interactive && "flipbook--interactive", className)} style={interactive ? ({ "--flip": turned, "--sheets": total } as React.CSSProperties) : ({ "--sheets": total } as React.CSSProperties)}>
      <div className="flipbook__book">
        <div className="flipbook__base" inert={!interactive || turned < total}>
          {endPage ?? (
            <div className="flipbook__blank">
              <span>✦</span>
            </div>
          )}
        </div>
        {sheets.map((sheet, i) => (
          <div key={i} className="flipbook__sheet" style={{ "--i": i, zIndex: i < turned ? i + 1 : total - i } as React.CSSProperties}>
            <div
              className={cn("flipbook__face flipbook__face--front", sheet.front.kind === "cover" && "flipbook__face--cover", interactive && i !== turned && "pointer-events-none")}
              onClick={interactive ? () => go(i + 1) : undefined}
              role={interactive ? "button" : undefined}
              tabIndex={interactive && turned === i ? 0 : -1}
              aria-label={interactive ? (i === 0 ? `Open ${title}` : "Next page") : undefined}
              onKeyDown={interactive ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), go(i + 1)) : undefined}
            >
              {renderFace(sheet.front)}
            </div>
            <div
              className={cn("flipbook__face flipbook__face--back", interactive && i !== turned - 1 && "pointer-events-none")}
              onClick={interactive ? () => go(i) : undefined}
              role={interactive ? "button" : undefined}
              tabIndex={-1}
              aria-label={interactive ? "Previous page" : undefined}
            >
              {renderFace(sheet.back)}
            </div>
          </div>
        ))}
      </div>

      {interactive && (
        <div className="mt-8 flex items-center justify-center gap-5 text-[0.72rem] uppercase tracking-[0.16em]">
          <button type="button" onClick={() => go(turned - 1)} disabled={turned === 0} className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink disabled:opacity-30" aria-label="Previous page">
            ←
          </button>
          <span aria-live="polite" className="min-w-44 text-center text-muted">
            {label}
          </span>
          <button type="button" onClick={() => go(turned + 1)} disabled={turned >= total} className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink disabled:opacity-30" aria-label={turned === 0 ? "Open book" : "Next page"}>
            →
          </button>
          {turned > 0 && (
            <button type="button" onClick={() => go(0)} className="text-muted hover:text-ink">
              Close
            </button>
          )}
        </div>
      )}
    </div>
  );
}
