"use client";

import { adjustStock } from "@/actions/admin/books";
import { ActionForm } from "@/components/ui/action-form";
import { SubmitButton } from "@/components/ui/submit-button";

export function StockInput({ bookId, stock }: { bookId: string; stock: number }) {
  return (
    <ActionForm action={adjustStock.bind(null, bookId)} className="flex items-center gap-2">
      <input name="stock" type="number" min={0} defaultValue={stock} key={stock} aria-label="Stock" className="field w-20 px-2 py-1.5 text-sm" />
      <SubmitButton className="text-xs uppercase tracking-[0.12em] text-muted hover:text-ink" pendingLabel="…">
        Set
      </SubmitButton>
    </ActionForm>
  );
}
