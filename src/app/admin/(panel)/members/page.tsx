import Link from "next/link";
import { ManualActivationForm } from "@/components/admin/membership-forms";
import { AdminHeader, Badge, Card, EmptyRow, FilterBar, MEMBERSHIP_STATUS_TONE, Table, Td, Th, humanize } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { syncExpiredMemberships } from "@/lib/memberships";
import { firstParam, formatDate, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Members" };
const PER_PAGE = 25;
const STATUSES = ["ACTIVE", "PENDING_PAYMENT", "EXPIRED", "CANCELLED", "NONE"] as const;

export default async function MembersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("members");
  await syncExpiredMemberships();
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status);
  const page = parsePage(params.page);

  const where: Prisma.MemberWhereInput = {};
  if (q) where.OR = [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }];
  if (status === "NONE") where.memberships = { none: {} };
  else if ((STATUSES as readonly string[]).includes(status)) where.memberships = { some: { status: status as "ACTIVE" } };

  const [total, members, plans, counts] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: PER_PAGE,
      skip: (page - 1) * PER_PAGE,
      include: { memberships: { orderBy: { updatedAt: "desc" }, take: 1, include: { plan: true } } },
    }),
    prisma.membershipPlan.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.membership.groupBy({ by: ["status"], _count: true }),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <AdminHeader title="Members" description={`${count("ACTIVE")} active · ${count("PENDING_PAYMENT")} awaiting payment · ${count("EXPIRED")} expired`} />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <FilterBar
            action="/admin/members"
            q={q}
            placeholder="Name or email…"
            filters={[{ name: "status", value: status, options: [{ value: "", label: "All members" }, ...STATUSES.map((s) => ({ value: s, label: s === "NONE" ? "No membership" : humanize(s) }))] }]}
          />
          <Table minWidth={680}>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Plan</Th>
                <Th>Status</Th>
                <Th>Period ends</Th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 && <EmptyRow colSpan={4}>No members found.</EmptyRow>}
              {members.map((m) => {
                const ms = m.memberships[0];
                return (
                  <tr key={m.id} className="hover:bg-canvas-alt/40">
                    <Td>
                      <Link href={`/admin/members/${m.id}`} className="font-medium hover:text-accent">
                        {m.name}
                      </Link>
                      <p className="text-xs text-muted">{m.email}</p>
                    </Td>
                    <Td>{ms ? ms.plan.name : <span className="text-muted">—</span>}</Td>
                    <Td>
                      {ms ? (
                        <div className="flex flex-wrap gap-1">
                          <Badge tone={MEMBERSHIP_STATUS_TONE[ms.status]}>{humanize(ms.status)}</Badge>
                          {ms.cancelAtPeriodEnd && ms.status === "ACTIVE" && <Badge tone="amber">Cancelling</Badge>}
                        </div>
                      ) : (
                        <Badge>Registered</Badge>
                      )}
                    </Td>
                    <Td className="text-muted">{ms?.currentPeriodEnd ? formatDate(ms.currentPeriodEnd, { dateStyle: "medium" }) : "—"}</Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          <div className="mt-6">
            <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/members" params={{ q, status }} />
          </div>
        </div>
        <Card title="Manually activate" description="Grant or extend a membership for a registered member.">
          {plans.length ? <ManualActivationForm plans={plans} /> : <p className="text-sm text-muted">Create a plan first.</p>}
        </Card>
      </div>
    </>
  );
}
