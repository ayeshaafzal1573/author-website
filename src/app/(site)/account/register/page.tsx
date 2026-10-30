import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MemberRegisterForm } from "@/components/site/auth-forms";
import { getCurrentMember } from "@/lib/auth/member";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const raw = (await searchParams).next;
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/membership";
  if (await getCurrentMember()) redirect(next);
  return (
    <div className="container-site flex justify-center py-20 md:py-28">
      <div className="w-full max-w-md">
        <p className="eyebrow text-center">Join</p>
        <h1 className="display-lg mb-4 mt-4 text-center">Create your account</h1>
        <p className="mb-12 text-center text-sm text-muted">An account lets you become a member and manage your subscription.</p>
        <MemberRegisterForm next={next} />
      </div>
    </div>
  );
}
