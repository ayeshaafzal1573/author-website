"use client";

import { updateOrderStatus } from "@/actions/admin/orders";
import { ActionForm } from "@/components/ui/action-form";
import { SelectField, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const OPTIONS = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => ({ value: s, label: s.charAt(0) + s.slice(1).toLowerCase() }));

export function OrderStatusForm({ orderId, status }: { orderId: string; status: string }) {
  return (
    <ActionForm action={updateOrderStatus.bind(null, orderId)} className="space-y-4" key={status}>
      <SelectField label="Status" name="status" defaultValue={status} options={OPTIONS} />
      <TextField label="Note (optional)" name="note" placeholder="e.g. Tracking number, call notes" />
      <p className="text-xs text-muted">Cancelling returns items to stock. Reinstating a cancelled order reserves stock again.</p>
      <SubmitButton className="btn-primary w-full">Update order</SubmitButton>
    </ActionForm>
  );
}
