import { notFound } from "next/navigation";
import { CancelMembershipActions, ManualActivationForm, PaymentActions } from "@/components/admin/membership-forms";
import { AdminHeader, Badge, Card, EmptyRow, MEMBERSHIP_STATUS_TONE, PAYMENT_STATUS_TONE, Table, Td, Th, humanize } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDate, formatDateTime, formatMoney } from "@/lib/utils";

export const metadata = { title: "Member" };

export default async function MemberPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("members");
  const { id } = await params;
  const [member, plans] = await Promise.all([
    prisma.member.findUnique({
      where: { id },
      include: {
        memberships: { orderBy: { createdAt: "desc" }, include: { plan: true } },
        payments: { orderBy: { createdAt: "desc" }, include: { membership: { include: { plan: true } }, verifiedBy: { select: { name: true } } } },
      },
    }),
    prisma.membershipPlan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!member) notFound();

  return (
    <>
      <AdminHeader title={member.name} description={`${member.email} · joined ${formatDate(member.createdAt)}`} back={{ href: "/admin/members", label: "Members" }} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <Card title="Memberships">
            {member.memberships.length === 0 ? (
              <p className="text-sm text-muted">This member has never subscribed.</p>
            ) : (
              <ul className="divide-y divide-line">
                {member.memberships.map((ms) => (
                  <li key={ms.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {ms.plan.name} <span className="text-xs font-normal text-muted">· {ms.provider === "STRIPE" ? "Stripe" : "Manual"}</span>
                        </p>
                        <p className="text-xs text-muted">
                          {ms.currentPeriodStart ? `${formatDate(ms.currentPeriodStart, { dateStyle: "medium" })} → ${formatDate(ms.currentPeriodEnd, { dateStyle: "medium" })}` : `Created ${formatDate(ms.createdAt, { dateStyle: "medium" })}`}
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Badge tone={MEMBERSHIP_STATUS_TONE[ms.status]}>{humanize(ms.status)}</Badge>
                        {ms.cancelAtPeriodEnd && ms.status === "ACTIVE" && <Badge tone="amber">Cancels at period end</Badge>}
                      </div>
                    </div>
                    {(ms.status === "ACTIVE" || ms.status === "PENDING_PAYMENT") && (
                      <div className="mt-3">
                        <CancelMembershipActions membershipId={ms.id} active={ms.status === "ACTIVE" && !ms.cancelAtPeriodEnd} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Subscription history" className="[&>div:last-child]:p-0">
            <Table minWidth={640} bare>
              <thead>
                <tr>
                  <Th>Date</Th>
                  <Th>Plan</Th>
                  <Th>Amount</Th>
                  <Th>Reference</Th>
                  <Th>Status</Th>
                  <Th />
                </tr>
              </thead>
              <tbody>
                {member.payments.length === 0 && <EmptyRow colSpan={6}>No payments.</EmptyRow>}
                {member.payments.map((p) => (
                  <tr key={p.id}>
                    <Td className="whitespace-nowrap">{formatDateTime(p.createdAt)}</Td>
                    <Td>{p.membership.plan.name}</Td>
                    <Td>{formatMoney(p.amount, p.currency)}</Td>
                    <Td>
                      {p.reference || "—"}
                      {p.notes && <p className="text-xs text-muted">{p.notes}</p>}
                      {p.verifiedBy && <p className="text-xs text-muted">by {p.verifiedBy.name}</p>}
                    </Td>
                    <Td>
                      <Badge tone={PAYMENT_STATUS_TONE[p.status]}>{humanize(p.status)}</Badge>
                    </Td>
                    <Td>{p.status === "PENDING" && <PaymentActions paymentId={p.id} />}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </div>
        <Card title="Activate or extend">{plans.length ? <ManualActivationForm plans={plans} defaultEmail={member.email} /> : <p className="text-sm text-muted">Create a plan first.</p>}</Card>
      </div>
    </>
  );
}
