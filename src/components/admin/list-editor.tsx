"use client";

import { useState } from "react";

type FieldDef = { key: string; label: string; placeholder?: string; wide?: boolean };

/** Repeating rows (links, achievements…) serialised as JSON into one hidden input. */
export function ListEditor({ name, fields, initial, addLabel = "Add item", max = 20 }: { name: string; fields: FieldDef[]; initial: Array<Record<string, string>>; addLabel?: string; max?: number }) {
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, ""]));
  const [rows, setRows] = useState<Array<Record<string, string>>>(initial.length ? initial : []);

  const update = (i: number, key: string, value: string) => setRows((r) => r.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  const move = (i: number, dir: -1 | 1) =>
    setRows((r) => {
      const j = i + dir;
      if (j < 0 || j >= r.length) return r;
      const next = [...r];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="space-y-3">
        {rows.map((row, i) => (
          <div key={i} className="flex gap-3 rounded-site border border-line bg-paper p-3">
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              {fields.map((f) => (
                <input key={f.key} value={row[f.key] ?? ""} onChange={(e) => update(i, f.key, e.target.value)} placeholder={f.placeholder ?? f.label} aria-label={f.label} className={`field py-2 text-sm ${f.wide ? "sm:col-span-2" : ""}`} />
              ))}
            </div>
            <div className="flex flex-col items-center justify-center gap-1 text-muted">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="px-1 hover:text-ink disabled:opacity-30" aria-label="Move up">
                ↑
              </button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="px-1 hover:text-ink disabled:opacity-30" aria-label="Move down">
                ↓
              </button>
              <button type="button" onClick={() => setRows((r) => r.filter((_, idx) => idx !== i))} className="px-1 text-danger hover:opacity-70" aria-label="Remove">
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
      {rows.length < max && (
        <button type="button" onClick={() => setRows((r) => [...r, blank()])} className="mt-3 text-xs uppercase tracking-[0.14em] text-ink hover:text-accent">
          + {addLabel}
        </button>
      )}
    </div>
  );
}
