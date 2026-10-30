import Link from "next/link";
import { PaymentActions } from "@/components/admin/membership-forms";
import { AdminHeader, Badge, EmptyRow, PAYMENT_STATUS_TONE, Table, Td, Th, humanize } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { firstParam, formatDateTime, formatMoney, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Payments" };
const PER_PAGE = 30;

export default async function PaymentsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("members");
  const params = await searchParams;
  const tab = firstParam(params.tab) === "history" ? "history" : "pending";
  const page = parsePage(params.page);
  const where = tab === "pending" ? { status: "PENDING" as const } : { status: { not: "PENDING" as const } };

  const [total, payments, pendingCount] = await Promise.all([
    prisma.subscriptionPayment.count({ where }),
    prisma.subscriptionPayment.findMany({
      where,
      orderBy: { createdAt: tab === "pending" ? "asc" : "desc" },
      take: PER_PAGE,
      skip: (page - 1) * PER_PAGE,
      include: { member: true, membership: { include: { plan: true } }, verifiedBy: { select: { name: true } } },
    }),
    prisma.subscriptionPayment.count({ where: { status: "PENDING" } }),
  ]);

  return (
    <>
      <AdminHeader title="Payments" description="Verify bank-transfer references and review subscription payment history." />
      <div className="mb-5 flex gap-2 text-xs">
        <Link href="/admin/payments" className={`rounded-full border px-3 py-1.5 ${tab === "pending" ? "border-ink bg-ink text-canvas" : "border-line bg-paper"}`}>
          Awaiting verification ({pendingCount})
        </Link>
        <Link href="/admin/payments?tab=history" className={`rounded-full border px-3 py-1.5 ${tab === "history" ? "border-ink bg-ink text-canvas" : "border-line bg-paper"}`}>
          History
        </Link>
      </div>
      <Table minWidth={760}>
        <thead>
          <tr>
            <Th>Submitted</Th>
            <Th>Member</Th>
            <Th>Plan</Th>
            <Th>Amount</Th>
            <Th>Reference</Th>
            <Th>Status</Th>
            {tab === "pending" && <Th className="text-right">Actions</Th>}
          </tr>
        </thead>
        <tbody>
          {payments.length === 0 && <EmptyRow colSpan={7}>{tab === "pending" ? "Nothing to verify. 🎉" : "No payments yet."}</EmptyRow>}
          {payments.map((p) => (
            <tr key={p.id}>
              <Td className="whitespace-nowrap">{formatDateTime(p.createdAt)}</Td>
              <Td>
                <Link href={`/admin/members/${p.memberId}`} className="hover:text-accent">
                  {p.member.name}
                </Link>
                <p className="text-xs text-muted">{p.member.email}</p>
              </Td>
              <Td>
                {p.membership.plan.name}
                <p className="text-xs text-muted">{p.provider === "STRIPE" ? "Stripe" : "Manual"}</p>
              </Td>
              <Td className="whitespace-nowrap">{formatMoney(p.amount, p.currency)}</Td>
              <Td>
                <span className="font-mono text-xs">{p.reference || "—"}</span>
                {p.notes && <p className="text-xs text-muted">{p.notes}</p>}
              </Td>
              <Td>
                <Badge tone={PAYMENT_STATUS_TONE[p.status]}>{humanize(p.status)}</Badge>
                {p.verifiedBy && <p className="mt-1 text-xs text-muted">{p.verifiedBy.name}</p>}
              </Td>
              {tab === "pending" && (
                <Td>
                  <PaymentActions paymentId={p.id} />
                </Td>
              )}
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/payments" params={{ tab: tab === "history" ? "history" : undefined }} />
      </div>
    </>
  );
}
