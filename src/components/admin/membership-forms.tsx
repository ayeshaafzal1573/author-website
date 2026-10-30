"use client";

import { useState } from "react";
import { adminCancelMembership, deletePlan, manuallyActivateMembership, rejectPayment, savePlan, verifyPayment } from "@/actions/admin/memberships";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Checkbox, SelectField, TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function ManualActivationForm({ plans, defaultEmail = "" }: { plans: Array<{ id: string; name: string }>; defaultEmail?: string }) {
  return (
    <ActionForm action={manuallyActivateMembership} resetOnSuccess={!defaultEmail} className="grid gap-4 sm:grid-cols-2">
      <TextField label="Member email" name="email" type="email" defaultValue={defaultEmail} required readOnly={Boolean(defaultEmail)} className="sm:col-span-2" />
      <SelectField label="Plan" name="planId" options={plans.map((p) => ({ value: p.id, label: p.name }))} />
      <TextField label="Billing periods" name="periods" type="number" min={1} max={36} defaultValue={1} hint="Months or years, per the plan." />
      <TextField label="Amount received" name="amount" type="number" step="0.01" min={0} placeholder="0.00" hint="Leave 0 for a complimentary membership." />
      <TextField label="Note" name="note" placeholder="e.g. Paid in cash at event" />
      <div className="sm:col-span-2">
        <SubmitButton pendingLabel="Activating…">Activate / extend membership</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function PaymentActions({ paymentId }: { paymentId: string }) {
  return (
    <div className="flex justify-end gap-4">
      <ConfirmButton action={() => verifyPayment(paymentId)} title="Verify this payment?" description="Confirm the money has arrived. The membership will be activated or extended immediately." confirmLabel="Verify & activate" tone="default" className="text-sm font-medium text-success hover:underline">
        Verify
      </ConfirmButton>
      <ConfirmButton action={() => rejectPayment(paymentId)} title="Reject this payment?" description="The member will be able to submit a new reference." confirmLabel="Reject">
        Reject
      </ConfirmButton>
    </div>
  );
}

export function CancelMembershipActions({ membershipId, active }: { membershipId: string; active: boolean }) {
  return (
    <div className="flex flex-wrap gap-4">
      {active && (
        <ConfirmButton action={() => adminCancelMembership(membershipId, false)} title="Cancel at period end?" description="The member keeps access until the current period ends." confirmLabel="Cancel at period end" tone="default">
          Cancel at period end
        </ConfirmButton>
      )}
      <ConfirmButton action={() => adminCancelMembership(membershipId, true)} title="Cancel immediately?" description="Access to members-only content ends right away." confirmLabel="Cancel now">
        Cancel immediately
      </ConfirmButton>
    </div>
  );
}

type Plan = { id?: string; name: string; slug: string; description: string; interval: "MONTH" | "YEAR"; price: string; features: string; highlighted: boolean; isActive: boolean; sortOrder: number };

export function PlanForm({ plan, onDone }: { plan: Plan; onDone?: () => void }) {
  return (
    <ActionForm action={savePlan.bind(null, plan.id ?? null)} onSuccess={onDone} resetOnSuccess={!plan.id} className="grid gap-4 sm:grid-cols-2">
      <TextField label="Plan name" name="name" defaultValue={plan.name} required />
      <TextField label="Slug" name="slug" defaultValue={plan.slug} hint="Optional." />
      <SelectField label="Billing" name="interval" defaultValue={plan.interval} options={[{ value: "MONTH", label: "Monthly" }, { value: "YEAR", label: "Yearly" }]} />
      <TextField label="Price" name="price" type="number" step="0.01" min={0} defaultValue={plan.price} required />
      <TextArea label="Description" name="description" defaultValue={plan.description} rows={2} className="sm:col-span-2" />
      <TextArea label="Features (one per line)" name="features" defaultValue={plan.features} rows={4} className="sm:col-span-2" />
      <TextField label="Display order" name="sortOrder" type="number" min={0} defaultValue={plan.sortOrder} />
      <div className="space-y-3 pt-6">
        <Checkbox label="Active (available to join)" name="isActive" defaultChecked={plan.isActive} />
        <Checkbox label="Highlight as recommended" name="highlighted" defaultChecked={plan.highlighted} />
      </div>
      <div className="flex gap-3 sm:col-span-2">
        <SubmitButton>{plan.id ? "Save plan" : "Create plan"}</SubmitButton>
        {onDone && (
          <button type="button" onClick={onDone} className="px-3 text-sm text-muted">
            Cancel
          </button>
        )}
      </div>
    </ActionForm>
  );
}

export function PlanRow({ plan, summary }: { plan: Plan & { id: string }; summary: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="rounded-site border border-line bg-paper p-5">
      {editing ? (
        <PlanForm plan={plan} onDone={() => setEditing(false)} />
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-4">
          {summary}
          <div className="flex gap-4">
            <button type="button" onClick={() => setEditing(true)} className="text-sm hover:text-accent">
              Edit
            </button>
            <ConfirmButton action={() => deletePlan(plan.id)} title="Delete plan?" description="Plans with members are deactivated instead of deleted." confirmLabel="Delete">
              Delete
            </ConfirmButton>
          </div>
        </div>
      )}
    </div>
  );
}
