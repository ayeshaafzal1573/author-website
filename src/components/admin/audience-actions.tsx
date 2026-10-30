"use client";

import { addSubscriber, deleteMessage, deleteSubscriber, setMessageRead, setSubscriberStatus } from "@/actions/admin/audience";
import { deleteMedia } from "@/actions/admin/media";
import { ActionButton } from "@/components/ui/action-button";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export function SubscriberActions({ id, status, email }: { id: string; status: "SUBSCRIBED" | "UNSUBSCRIBED"; email: string }) {
  return (
    <div className="flex justify-end gap-4">
      {status === "SUBSCRIBED" ? (
        <ConfirmButton action={() => setSubscriberStatus(id, "UNSUBSCRIBED")} title="Unsubscribe?" description={`${email} will no longer be included in exports of active subscribers.`} confirmLabel="Unsubscribe" tone="default">
          Unsubscribe
        </ConfirmButton>
      ) : (
        <ConfirmButton action={() => setSubscriberStatus(id, "SUBSCRIBED")} title="Re-subscribe?" description="Only do this if the person asked to be added back." confirmLabel="Re-subscribe" tone="default">
          Re-subscribe
        </ConfirmButton>
      )}
      <ConfirmButton action={() => deleteSubscriber(id)} title="Delete subscriber?" description="This permanently removes their record." confirmLabel="Delete">
        Delete
      </ConfirmButton>
    </div>
  );
}

export function AddSubscriberForm() {
  return (
    <ActionForm action={addSubscriber} resetOnSuccess className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <TextField label="Email" name="email" type="email" required className="flex-1" />
      <TextField label="Name (optional)" name="name" className="flex-1" />
      <SubmitButton className="btn-primary px-5 py-3">Add</SubmitButton>
    </ActionForm>
  );
}

export function MessageActions({ id, isRead }: { id: string; isRead: boolean }) {
  return (
    <div className="flex gap-4">
      <ActionButton action={() => setMessageRead(id, !isRead)}>{isRead ? "Mark unread" : "Mark read"}</ActionButton>
      <ConfirmButton action={() => deleteMessage(id)} title="Delete message?" description="This cannot be undone." confirmLabel="Delete">
        Delete
      </ConfirmButton>
    </div>
  );
}

export function MediaActions({ id, url }: { id: string; url: string }) {
  const { toast } = useToast();
  return (
    <div className="flex items-center justify-between gap-2 text-xs">
      <button
        type="button"
        className="hover:text-accent"
        onClick={async () => {
          const absolute = url.startsWith("http") ? url : `${window.location.origin}${url}`;
          try {
            await navigator.clipboard.writeText(absolute);
            toast("URL copied");
          } catch {
            toast("Could not copy", "error");
          }
        }}
      >
        Copy URL
      </button>
      <ConfirmButton action={() => deleteMedia(id)} title="Delete file?" description="Any page using this image will show a placeholder instead." confirmLabel="Delete" className="text-danger hover:underline">
        Delete
      </ConfirmButton>
    </div>
  );
}
