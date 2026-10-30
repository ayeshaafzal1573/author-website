"use client";

import { useFormPending } from "@/components/ui/action-form";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden className={cn("inline-block h-3.5 w-3.5 animate-spin rounded-full border border-current border-t-transparent", className)} />;
}

export function SubmitButton({
  children,
  pendingLabel,
  className = "btn-primary",
  name,
  value,
}: {
  children: React.ReactNode;
  pendingLabel?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const pending = useFormPending();
  return (
    <button type="submit" disabled={pending} className={className} name={name} value={value}>
      {pending && <Spinner />}
      {pending ? pendingLabel ?? "Saving…" : children}
    </button>
  );
}
