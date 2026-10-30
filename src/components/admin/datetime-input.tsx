"use client";

import { useState } from "react";
import { useFieldError } from "@/components/ui/action-form";

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Shows a local date/time picker but submits an ISO timestamp, so the server never guesses the timezone. */
export function DateTimeInput({ name, label, defaultValue, hint }: { name: string; label: string; defaultValue?: string | null; hint?: string }) {
  const [local, setLocal] = useState(toLocalInput(defaultValue));
  const error = useFieldError(name);
  const iso = local ? new Date(local).toISOString() : "";
  return (
    <div>
      <label htmlFor={`${name}-local`} className="field-label">
        {label}
      </label>
      <input id={`${name}-local`} type="datetime-local" value={local} onChange={(e) => setLocal(e.target.value)} className="field" />
      <input type="hidden" name={name} value={iso} />
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
