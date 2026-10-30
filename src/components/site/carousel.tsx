"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Scroll-snap carousel with accessible previous/next controls. Children are the slides. */
export function Carousel({ children, label }: { children: React.ReactNode; label: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    const el = trackRef.current;
    if (!el) return;
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };

  return (
    <section aria-roledescription="carousel" aria-label={label}>
      <div ref={trackRef} className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-px-5 px-5 sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:mx-0 lg:scroll-px-0 lg:px-0">
        {children}
      </div>
      <div className="mt-10 flex justify-end gap-3">
        {[
          { dir: -1 as const, label: "Previous", enabled: canPrev, glyph: "←" },
          { dir: 1 as const, label: "Next", enabled: canNext, glyph: "→" },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            onClick={() => scroll(b.dir)}
            disabled={!b.enabled}
            aria-label={`${b.label} slide`}
            className="flex h-12 w-12 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink disabled:opacity-30 disabled:hover:border-line"
          >
            {b.glyph}
          </button>
        ))}
      </div>
    </section>
  );
}

export function CarouselSlide({ children }: { children: React.ReactNode }) {
  return <div className="w-[68%] shrink-0 snap-start sm:w-[42%] lg:w-[calc((100%-4.5rem)/4)]">{children}</div>;
}
