"use client";

import { cancelMyMembership, resumeMyMembership, submitPaymentReference } from "@/actions/member";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function PaymentReferenceForm({ membershipId, amount, instructions, cta }: { membershipId: string; amount: string; instructions: string; cta: string }) {
  return (
    <div className="mt-6 bg-canvas-alt p-6" style={{ borderRadius: "var(--radius)" }}>
      <p className="field-label">How to pay — {amount}</p>
      <p className="whitespace-pre-line text-sm leading-relaxed">{instructions}</p>
      <ActionForm action={submitPaymentReference} className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end" resetOnSuccess>
        <input type="hidden" name="membershipId" value={membershipId} />
        <TextField label="Transaction reference" name="reference" required className="flex-1" placeholder="e.g. bank transfer ID" />
        <SubmitButton pendingLabel="Submitting…">{cta}</SubmitButton>
      </ActionForm>
    </div>
  );
}

export function CancelMembershipButton({ membershipId, pending }: { membershipId: string; pending?: boolean }) {
  return (
    <ConfirmButton
      action={() => cancelMyMembership(membershipId)}
      title={pending ? "Cancel this request?" : "Cancel your membership?"}
      description={pending ? "Your pending membership will be withdrawn." : "You will keep access until the end of the current period. Members-only essays will be locked after that."}
      confirmLabel={pending ? "Withdraw" : "Cancel membership"}
    >
      {pending ? "Withdraw request" : "Cancel membership"}
    </ConfirmButton>
  );
}

export function ResumeMembershipButton({ membershipId }: { membershipId: string }) {
  return (
    <ConfirmButton action={() => resumeMyMembership(membershipId)} title="Keep your membership?" description="Your membership will continue beyond the current period." confirmLabel="Keep membership" tone="default">
      Undo cancellation
    </ConfirmButton>
  );
}
