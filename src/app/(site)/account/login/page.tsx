import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MemberLoginForm } from "@/components/site/auth-forms";
import { getCurrentMember } from "@/lib/auth/member";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

function safeNext(next?: string) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentMember()) redirect(next);
  return (
    <div className="container-site flex justify-center py-20 md:py-28">
      <div className="w-full max-w-md">
        <p className="eyebrow text-center">Members</p>
        <h1 className="display-lg mb-12 mt-4 text-center">Welcome back</h1>
        <MemberLoginForm next={next} />
      </div>
    </div>
  );
}
