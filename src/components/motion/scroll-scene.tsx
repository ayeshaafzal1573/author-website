"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

function motionAllowed(level: "full" | "subtle") {
  const root = document.documentElement;
  if (!("motionReady" in root.dataset)) return false;
  return level === "subtle" || root.dataset.motion === "full";
}

/**
 * Publishes scroll progress (0 → 1) as the CSS variable --p, without re-rendering React.
 * - "sticky": progress through a tall section whose child is position: sticky (scrollytelling).
 * - "pass":   progress while the element travels through the viewport (parallax, text highlight).
 */
export function ScrollScene({ children, className, mode = "sticky", level = "full" }: { children: React.ReactNode; className?: string; mode?: "sticky" | "pass"; level?: "full" | "subtle" }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!motionAllowed(level)) {
      // Static end state: open book, fully highlighted text, neutral parallax.
      el.style.setProperty("--p", mode === "sticky" ? "1" : "0.5");
      el.dataset.static = "";
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const raw = mode === "sticky" ? -rect.top / Math.max(1, rect.height - vh) : (vh - rect.top) / (vh + rect.height);
      el.style.setProperty("--p", Math.min(1, Math.max(0, raw)).toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mode, level]);

  return (
    <div ref={ref} data-scene={mode} className={cn("scene", className)} style={{ "--p": mode === "sticky" ? 0 : 0.5 } as React.CSSProperties}>
      {children}
    </div>
  );
}
