"use client";

import { startMembership } from "@/actions/member";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";

export function PlanButton({ planId, label, highlighted }: { planId: string; label: string; highlighted?: boolean }) {
  return (
    <ActionForm action={startMembership} refreshOnSuccess={false}>
      <input type="hidden" name="planId" value={planId} />
      <SubmitButton className={highlighted ? "btn-primary w-full" : "btn-secondary w-full"} pendingLabel="One moment…">
        {label}
      </SubmitButton>
    </ActionForm>
  );
}
