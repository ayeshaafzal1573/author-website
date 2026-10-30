import "server-only";
import { cache } from "react";
import { prisma } from "@/lib/db";
import type { BillingInterval } from "@/generated/prisma/enums";

export function addInterval(from: Date, interval: BillingInterval, count = 1) {
  const date = new Date(from);
  if (interval === "YEAR") date.setFullYear(date.getFullYear() + count);
  else date.setMonth(date.getMonth() + count);
  return date;
}

let lastSync = 0;

/**
 * Marks memberships whose paid period has ended as EXPIRED (or CANCELLED if cancellation was requested).
 * Bookkeeping only — access checks always compare currentPeriodEnd themselves — so it runs at most once a minute.
 */
export async function syncExpiredMemberships() {
  if (Date.now() - lastSync < 60_000) return;
  lastSync = Date.now();
  await prisma.$executeRaw`
    UPDATE "Membership"
    SET status = CASE WHEN "cancelAtPeriodEnd" THEN 'CANCELLED'::"MembershipStatus" ELSE 'EXPIRED'::"MembershipStatus" END,
        "cancelledAt" = CASE WHEN "cancelAtPeriodEnd" THEN now() ELSE "cancelledAt" END,
        "updatedAt" = now()
    WHERE status = 'ACTIVE' AND "currentPeriodEnd" < now()`;
}

/** A member has access when an ACTIVE membership's paid period has not ended. */
export const getActiveMembership = cache(async (memberId: string | null | undefined) => {
  if (!memberId) return null;
  return prisma.membership.findFirst({
    where: { memberId, status: "ACTIVE", currentPeriodEnd: { gt: new Date() } },
    include: { plan: true },
    orderBy: { currentPeriodEnd: "desc" },
  });
});

/**
 * Applies a verified payment: activates the membership and extends its period.
 * Renewals stack on top of the remaining period rather than overwriting it.
 */
export async function applyPaidPeriod(membershipId: string, opts: { periods?: number } = {}) {
  const membership = await prisma.membership.findUniqueOrThrow({ where: { id: membershipId }, include: { plan: true } });
  const now = new Date();
  const stillRunning = membership.status === "ACTIVE" && membership.currentPeriodEnd && membership.currentPeriodEnd > now;
  const start = stillRunning ? membership.currentPeriodEnd! : now;
  const end = addInterval(start, membership.plan.interval, opts.periods ?? 1);
  await prisma.membership.update({
    where: { id: membershipId },
    data: {
      status: "ACTIVE",
      currentPeriodStart: stillRunning ? membership.currentPeriodStart : now,
      currentPeriodEnd: end,
      cancelAtPeriodEnd: false,
      cancelledAt: null,
    },
  });
  return { periodStart: start, periodEnd: end };
}
