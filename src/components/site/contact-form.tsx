"use client";

import { sendContactMessage } from "@/actions/public";
import { ActionForm } from "@/components/ui/action-form";
import { TextArea, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function ContactForm() {
  return (
    <ActionForm action={sendContactMessage} resetOnSuccess refreshOnSuccess={false} className="grid gap-6 sm:grid-cols-2">
      <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <TextField label="Name" name="name" required autoComplete="name" />
      <TextField label="Email" name="email" type="email" required autoComplete="email" />
      <TextField label="Subject" name="subject" className="sm:col-span-2" />
      <TextArea label="Message" name="message" required rows={7} className="sm:col-span-2" />
      <div className="sm:col-span-2">
        <SubmitButton pendingLabel="Sending…">Send message</SubmitButton>
      </div>
    </ActionForm>
  );
}
