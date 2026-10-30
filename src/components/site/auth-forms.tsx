"use client";

import Link from "next/link";
import { loginMember, registerMember } from "@/actions/member";
import { ActionForm } from "@/components/ui/action-form";
import { TextField } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";

export function MemberLoginForm({ next }: { next: string }) {
  return (
    <ActionForm action={loginMember} className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required />
      <SubmitButton className="btn-primary w-full" pendingLabel="Signing in…">
        Sign in
      </SubmitButton>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={`/account/register?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </ActionForm>
  );
}

export function MemberRegisterForm({ next }: { next: string }) {
  return (
    <ActionForm action={registerMember} className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <TextField label="Full name" name="name" autoComplete="name" required />
      <TextField label="Email" name="email" type="email" autoComplete="email" required />
      <TextField label="Password" name="password" type="password" autoComplete="new-password" required hint="At least 10 characters." />
      <SubmitButton className="btn-primary w-full" pendingLabel="Creating account…">
        Create account
      </SubmitButton>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="text-ink underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </ActionForm>
  );
}
