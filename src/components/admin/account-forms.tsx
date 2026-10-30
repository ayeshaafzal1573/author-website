"use client";

import { useState } from "react";
import { changeAdminPassword, updateAdminProfile } from "@/actions/admin/auth";
import { createAdminUser, deleteAdminUser, updateAdminUser } from "@/actions/admin/users";
import { ImageField } from "@/components/admin/image-field";
import { ActionForm } from "@/components/ui/action-form";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { Checkbox, SelectField, TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

const ROLE_OPTIONS = [
  { value: "EDITOR", label: "Editor — articles, author profile, media" },
  { value: "ADMIN", label: "Admin — everything except admin users" },
  { value: "OWNER", label: "Owner — full access" },
];

export function AdminProfileForm({ name, email, avatarUrl }: { name: string; email: string; avatarUrl: string }) {
  return (
    <ActionForm action={updateAdminProfile} className="space-y-5">
      <TextField label="Name" name="name" defaultValue={name} required />
      <TextField label="Email" name="email" type="email" defaultValue={email} required />
      <ImageField name="avatarUrl" label="Avatar" defaultValue={avatarUrl} aspect="aspect-square w-28" />
      <SubmitButton>Save profile</SubmitButton>
    </ActionForm>
  );
}

export function AdminPasswordForm() {
  return (
    <ActionForm action={changeAdminPassword} className="space-y-5" resetOnSuccess>
      <TextField label="Current password" name="current" type="password" autoComplete="current-password" required />
      <TextField label="New password" name="password" type="password" autoComplete="new-password" required hint="At least 10 characters." />
      <TextField label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required />
      <SubmitButton>Change password</SubmitButton>
    </ActionForm>
  );
}

export function CreateAdminForm() {
  return (
    <ActionForm action={createAdminUser} resetOnSuccess className="space-y-4">
      <TextField label="Name" name="name" required />
      <TextField label="Email" name="email" type="email" required />
      <SelectField label="Role" name="role" defaultValue="EDITOR" options={ROLE_OPTIONS} />
      <TextField label="Temporary password" name="password" type="password" autoComplete="new-password" required hint="At least 10 characters. Ask them to change it after signing in." />
      <SubmitButton>Add admin</SubmitButton>
    </ActionForm>
  );
}

export function AdminUserRow({ user, isSelf }: { user: { id: string; name: string; email: string; role: string; isActive: boolean; lastLogin: string }; isSelf: boolean }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-medium">
            {user.name} {isSelf && <span className="text-xs font-normal text-muted">(you)</span>}
            {!user.isActive && <span className="ml-2 text-xs font-normal text-danger">deactivated</span>}
          </p>
          <p className="text-xs text-muted">
            {user.email} · {user.role.toLowerCase()} · last sign-in {user.lastLogin}
          </p>
        </div>
        {!isSelf && (
          <div className="flex gap-4">
            <button type="button" onClick={() => setEditing((v) => !v)} className="text-sm hover:text-accent">
              {editing ? "Close" : "Edit"}
            </button>
            <ConfirmButton action={() => deleteAdminUser(user.id)} title={`Remove ${user.name}?`} description="They will lose access immediately." confirmLabel="Remove">
              Remove
            </ConfirmButton>
          </div>
        )}
      </div>
      {editing && (
        <ActionForm action={updateAdminUser.bind(null, user.id)} onSuccess={() => setEditing(false)} className="mt-4 grid gap-4 bg-canvas-alt/50 p-4 sm:grid-cols-2">
          <SelectField label="Role" name="role" defaultValue={user.role} options={ROLE_OPTIONS} />
          <TextField label="Reset password (optional)" name="password" type="password" autoComplete="new-password" />
          <Checkbox label="Active" name="isActive" defaultChecked={user.isActive} hint="Deactivated users cannot sign in." />
          <div className="sm:text-right">
            <SubmitButton>Save</SubmitButton>
          </div>
        </ActionForm>
      )}
    </li>
  );
}
