import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

async function unsubscribeAction(formData: FormData) {
  "use server";
  const token = String(formData.get("token") || "");
  if (token) await prisma.subscriber.updateMany({ where: { unsubscribeToken: token }, data: { status: "UNSUBSCRIBED" } });
  redirect(`/newsletter/unsubscribe?token=${encodeURIComponent(token)}&done=1`);
}

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string; done?: string }> }) {
  const { token, done } = await searchParams;
  const subscriber = token ? await prisma.subscriber.findUnique({ where: { unsubscribeToken: token } }) : null;

  return (
    <div className="container-narrow py-24 text-center md:py-32">
      {!subscriber ? (
        <>
          <h1 className="display-lg">Link not recognised</h1>
          <p className="mt-5 text-muted">This unsubscribe link is invalid or has expired.</p>
        </>
      ) : done || subscriber.status === "UNSUBSCRIBED" ? (
        <>
          <h1 className="display-lg">You&rsquo;ve been unsubscribed</h1>
          <p className="mt-5 text-muted">{subscriber.email} will no longer receive the newsletter. You&rsquo;re welcome back any time.</p>
          <Link href="/" className="btn-secondary mt-10">
            Return home
          </Link>
        </>
      ) : (
        <>
          <h1 className="display-lg">Unsubscribe?</h1>
          <p className="mt-5 text-muted">Stop sending the newsletter to {subscriber.email}.</p>
          <form action={unsubscribeAction} className="mt-10">
            <input type="hidden" name="token" value={token} />
            <button type="submit" className="btn-primary">
              Unsubscribe
            </button>
          </form>
        </>
      )}
    </div>
  );
}
