"use client";

import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { Spinner } from "@/components/ui/submit-button";
import type { ClientActionResult } from "@/components/ui/action-form";
import { cn } from "@/lib/utils";

export function ConfirmButton({
  action,
  children,
  title = "Are you sure?",
  description,
  confirmLabel = "Confirm",
  tone = "danger",
  className,
}: {
  action: () => Promise<ClientActionResult>;
  children: React.ReactNode;
  title?: string;
  description?: string;
  confirmLabel?: string;
  tone?: "danger" | "default";
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  function run() {
    startTransition(async () => {
      const result = await action();
      dialogRef.current?.close();
      if (result.message) toast(result.message, result.ok ? "success" : "error");
      if (result.ok) {
        if (result.redirectTo) router.push(result.redirectTo);
        else router.refresh();
      }
    });
  }

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={className ?? (tone === "danger" ? "text-sm text-danger hover:underline" : "text-sm text-ink hover:text-accent")}>
        {children}
      </button>
      <dialog
        ref={dialogRef}
        className="m-auto w-[min(92vw,420px)] border border-line bg-paper p-0 text-ink backdrop:bg-ink/30 backdrop:backdrop-blur-[2px]"
        style={{ borderRadius: "var(--radius)" }}
        onClick={(e) => e.target === dialogRef.current && !pending && dialogRef.current?.close()}
      >
        <div className="p-7">
          <h2 className="font-serif text-2xl">{title}</h2>
          {description && <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>}
          <div className="mt-7 flex justify-end gap-3">
            <button type="button" className="px-4 py-2 text-sm text-muted hover:text-ink" onClick={() => dialogRef.current?.close()} disabled={pending}>
              Cancel
            </button>
            <button
              type="button"
              onClick={run}
              disabled={pending}
              className={cn("inline-flex items-center gap-2 px-5 py-2 text-sm text-white disabled:opacity-60", tone === "danger" ? "bg-danger hover:bg-danger/90" : "bg-ink hover:bg-accent")}
              style={{ borderRadius: "var(--radius)" }}
            >
              {pending && <Spinner />}
              {confirmLabel}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
