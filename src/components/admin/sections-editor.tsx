"use client";

import { useState } from "react";
import { SECTION_LABELS, type HomeSection } from "@/lib/settings-schema";
import { cn } from "@/lib/utils";

export function SectionsEditor({ name, initial }: { name: string; initial: HomeSection[] }) {
  const [sections, setSections] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);

  const update = (key: string, patch: Partial<HomeSection>) => setSections((s) => s.map((sec) => (sec.key === key ? { ...sec, ...patch } : sec)));
  const move = (i: number, dir: -1 | 1) =>
    setSections((s) => {
      const j = i + dir;
      if (j < 0 || j >= s.length) return s;
      const next = [...s];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(sections)} />
      <ol className="divide-y divide-line rounded-site border border-line bg-paper">
        {sections.map((section, i) => (
          <li key={section.key}>
            <div className="flex items-center gap-4 px-4 py-3">
              <span className="w-5 text-xs text-muted">{i + 1}</span>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={section.visible} onChange={(e) => update(section.key, { visible: e.target.checked })} className="h-4 w-4 accent-[var(--c-accent)]" aria-label={`Show ${SECTION_LABELS[section.key]}`} />
              </label>
              <span className={cn("flex-1 text-sm", !section.visible && "text-muted line-through")}>{SECTION_LABELS[section.key]}</span>
              {section.key !== "hero" && (
                <button type="button" onClick={() => setOpen(open === section.key ? null : section.key)} className="text-xs text-muted hover:text-ink">
                  {open === section.key ? "Close" : "Edit text"}
                </button>
              )}
              <div className="flex gap-1 text-muted">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1.5 hover:text-ink disabled:opacity-30" aria-label="Move up">
                  ↑
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === sections.length - 1} className="px-1.5 hover:text-ink disabled:opacity-30" aria-label="Move down">
                  ↓
                </button>
              </div>
            </div>
            {open === section.key && (
              <div className="grid gap-3 border-t border-line bg-canvas-alt/40 p-4 sm:grid-cols-2">
                <label className="block">
                  <span className="field-label">Eyebrow</span>
                  <input className="field py-2 text-sm" value={section.eyebrow} onChange={(e) => update(section.key, { eyebrow: e.target.value })} />
                </label>
                <label className="block">
                  <span className="field-label">Title</span>
                  <input className="field py-2 text-sm" value={section.title} onChange={(e) => update(section.key, { title: e.target.value })} />
                </label>
                <label className="block sm:col-span-2">
                  <span className="field-label">Subtitle / description</span>
                  <textarea className="field py-2 text-sm" rows={2} value={section.subtitle} onChange={(e) => update(section.key, { subtitle: e.target.value })} />
                </label>
              </div>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">Tick to show a section, use the arrows to reorder. Sections without content (e.g. no featured book) are hidden automatically.</p>
    </div>
  );
}
