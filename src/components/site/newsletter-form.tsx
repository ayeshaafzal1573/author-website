"use client";

import { useId } from "react";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";
import { useFieldError } from "@/components/ui/action-form";
import { subscribeToNewsletter } from "@/actions/public";
import { cn } from "@/lib/utils";

function EmailInput({ dark }: { dark?: boolean }) {
  const error = useFieldError("email");
  const id = useId();
  return (
    <div className="flex-1">
      <label htmlFor={id} className="sr-only">
        Email address
      </label>
      <input
        id={id}
        type="email"
        name="email"
        required
        placeholder="Your email address"
        autoComplete="email"
        className={cn(
          "w-full border-0 border-b bg-transparent px-0 py-3 text-base focus:outline-none",
          dark ? "border-canvas/40 text-canvas placeholder:text-canvas/50 focus:border-canvas" : "border-ink/30 text-ink placeholder:text-muted/70 focus:border-ink",
        )}
      />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export function NewsletterForm({ source = "website", dark = false }: { source?: string; dark?: boolean }) {
  return (
    <ActionForm action={subscribeToNewsletter} resetOnSuccess refreshOnSuccess={false} className="flex w-full flex-col gap-4 sm:flex-row sm:items-end">
      <input type="hidden" name="source" value={source} />
      {/* Honeypot: hidden from people, tempting for bots. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <EmailInput dark={dark} />
      <SubmitButton className={dark ? "btn border border-canvas bg-canvas text-ink hover:bg-accent hover:border-accent hover:text-canvas" : "btn-primary"} pendingLabel="Subscribing…">
        Subscribe
      </SubmitButton>
    </ActionForm>
  );
}
