"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ClientActionResult } from "@/components/ui/action-form";
import { useToast } from "@/components/ui/toast";

/** One-click server action (no confirmation) for low-risk toggles. */
export function ActionButton({ action, children, className }: { action: () => Promise<ClientActionResult>; children: React.ReactNode; className?: string }) {
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  return (
    <button
      type="button"
      disabled={pending}
      className={className ?? "text-sm hover:text-accent disabled:opacity-50"}
      onClick={() =>
        start(async () => {
          const result = await action();
          if (result.message) toast(result.message, result.ok ? "success" : "error");
          if (result.ok) router.refresh();
        })
      }
    >
      {children}
    </button>
  );
}
