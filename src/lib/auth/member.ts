import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth/session";

export const getCurrentMember = cache(async () => {
  const session = await readSession("member");
  const member = session?.member;
  if (!member) return null;
  return { id: member.id, email: member.email, name: member.name, stripeCustomerId: member.stripeCustomerId };
});
export type CurrentMember = NonNullable<Awaited<ReturnType<typeof getCurrentMember>>>;

export async function requireMemberPage(next = "/account") {
  const member = await getCurrentMember();
  if (!member) redirect(`/account/login?next=${encodeURIComponent(next)}`);
  return member;
}
