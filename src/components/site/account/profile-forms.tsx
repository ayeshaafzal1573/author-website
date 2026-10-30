"use client";

import { changeMemberPassword, updateMemberProfile } from "@/actions/member";
import { ActionForm } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function MemberProfileForm({ name, email }: { name: string; email: string }) {
  return (
    <ActionForm action={updateMemberProfile} className="space-y-5">
      <TextField label="Name" name="name" defaultValue={name} required />
      <TextField label="Email" name="email_display" defaultValue={email} disabled hint="Contact us to change your email address." />
      <SubmitButton className="btn-secondary">Save profile</SubmitButton>
    </ActionForm>
  );
}

export function MemberPasswordForm() {
  return (
    <ActionForm action={changeMemberPassword} className="space-y-5" resetOnSuccess>
      <TextField label="Current password" name="current" type="password" autoComplete="current-password" required />
      <TextField label="New password" name="password" type="password" autoComplete="new-password" required hint="At least 10 characters." />
      <TextField label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required />
      <SubmitButton className="btn-secondary">Change password</SubmitButton>
    </ActionForm>
  );
}
