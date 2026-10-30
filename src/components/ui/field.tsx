"use client";

import { useId } from "react";
import { useFieldError } from "@/components/ui/action-form";
import { cn } from "@/lib/utils";

type BaseProps = { label: string; name: string; hint?: string; className?: string; required?: boolean };

function FieldShell({ label, hint, error, id, className, required, children }: { label: string; hint?: string; error?: string; id: string; className?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
        {required && <span className="text-accent"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({
  label,
  name,
  hint,
  className,
  required,
  ...input
}: BaseProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <input
        id={id}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn("field", error && "border-danger")}
        {...input}
      />
    </FieldShell>
  );
}

export function TextArea({
  label,
  name,
  hint,
  className,
  required,
  rows = 4,
  ...input
}: BaseProps & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <textarea id={id} name={name} rows={rows} aria-invalid={Boolean(error)} className={cn("field resize-y", error && "border-danger")} {...input} />
    </FieldShell>
  );
}

export function SelectField({
  label,
  name,
  hint,
  className,
  required,
  options,
  ...input
}: BaseProps & { options: Array<{ value: string; label: string }> } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "name">) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <FieldShell label={label} hint={hint} error={error} id={id} className={className} required={required}>
      <select id={id} name={name} aria-invalid={Boolean(error)} className={cn("field appearance-none bg-[length:12px] bg-[right_1rem_center] bg-no-repeat pr-10", error && "border-danger")} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='none' stroke='%23777267' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")" }} {...input}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function Checkbox({ label, name, hint, defaultChecked, className }: { label: string; name: string; hint?: string; defaultChecked?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <input id={id} type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 h-4 w-4 accent-[var(--c-accent)]" />
      <label htmlFor={id} className="text-sm leading-snug">
        <span className="text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      </label>
    </div>
  );
}
