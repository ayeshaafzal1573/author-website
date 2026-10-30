import Link from "next/link";
import { Badge, Card, EmptyRow, MEMBERSHIP_STATUS_TONE, ORDER_STATUS_TONE, Stat, Table, Td, Th, humanize } from "@/components/admin/ui";
import { ToastOnMount } from "@/components/ui/toast";
import { can, requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { syncExpiredMemberships } from "@/lib/memberships";
import { getSettings } from "@/lib/settings";
import { formatDate, formatMoney, toNumber } from "@/lib/utils";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const admin = await requireAdminPage();
  const { denied } = await searchParams;
  await syncExpiredMemberships();
  const settings = await getSettings();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const store = can(admin.role, "store");
  const members = can(admin.role, "members");

  type Stats = {
    articles: number; drafts: number; books: number; lowStock: number; orders: number; pendingOrders: number;
    subscribers: number; activeMembers: number; expiredMembers: number;
    orderRevenue: number; orderRevenueMonth: number; memberRevenue: number; memberRevenueMonth: number;
  };
  // All dashboard numbers in a single round trip.
  const [[stats], recentOrders, recentSubscribers, recentMembers] = await Promise.all([
    prisma.$queryRaw<Stats[]>`
      SELECT
        (SELECT count(*) FROM "Article")::int AS "articles",
        (SELECT count(*) FROM "Article" WHERE status = 'DRAFT')::int AS "drafts",
        (SELECT count(*) FROM "Book")::int AS "books",
        (SELECT count(*) FROM "Book" WHERE purchasable AND stock <= 5)::int AS "lowStock",
        (SELECT count(*) FROM "Order")::int AS "orders",
        (SELECT count(*) FROM "Order" WHERE status = 'PENDING')::int AS "pendingOrders",
        (SELECT count(*) FROM "Subscriber" WHERE status = 'SUBSCRIBED')::int AS "subscribers",
        (SELECT count(*) FROM "Membership" WHERE status = 'ACTIVE' AND "currentPeriodEnd" > now())::int AS "activeMembers",
        (SELECT count(*) FROM "Membership" WHERE status = 'EXPIRED')::int AS "expiredMembers",
        (SELECT coalesce(sum(total), 0) FROM "Order" WHERE status = 'DELIVERED')::float8 AS "orderRevenue",
        (SELECT coalesce(sum(total), 0) FROM "Order" WHERE status = 'DELIVERED' AND "createdAt" >= ${monthStart})::float8 AS "orderRevenueMonth",
        (SELECT coalesce(sum(amount), 0) FROM "SubscriptionPayment" WHERE status = 'PAID')::float8 AS "memberRevenue",
        (SELECT coalesce(sum(amount), 0) FROM "SubscriptionPayment" WHERE status = 'PAID' AND "createdAt" >= ${monthStart})::float8 AS "memberRevenueMonth"`,
    store ? prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 6 }) : [],
    members ? prisma.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 6 }) : [],
    members ? prisma.membership.findMany({ orderBy: { updatedAt: "desc" }, take: 5, include: { member: true, plan: true } }) : [],
  ]);
  const { articles, drafts, books, lowStock, orders, pendingOrders, subscribers, activeMembers, expiredMembers } = stats;

  const money = (v: unknown) => formatMoney(toNumber(v as number), settings.currency);

  return (
    <div>
      {denied && <ToastOnMount message="You don't have permission to view that page." tone="error" />}
      <div className="mb-8">
        <p className="text-[0.7rem] uppercase tracking-[0.2em] text-muted">{formatDate(now, { weekday: "long", month: "long", day: "numeric" })}</p>
        <h1 className="mt-1 font-serif text-3xl">Welcome back, {admin.name.split(" ")[0]}</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Articles" value={articles} hint={`${drafts} draft${drafts === 1 ? "" : "s"}`} href="/admin/articles" />
        <Stat label="Books" value={books} hint={lowStock ? `${lowStock} low on stock` : "Stock healthy"} href={store ? "/admin/books" : undefined} />
        <Stat label="Orders" value={orders} hint={`${pendingOrders} pending`} href={store ? "/admin/orders" : undefined} />
        <Stat label="Subscribers" value={subscribers} hint="Newsletter" href={members ? "/admin/subscribers" : undefined} />
        <Stat label="Active members" value={activeMembers} href={members ? "/admin/members?status=ACTIVE" : undefined} />
        <Stat label="Expired memberships" value={expiredMembers} href={members ? "/admin/members?status=EXPIRED" : undefined} />
        {(store || members) && (
          <>
            <Stat label="Book revenue" value={money(stats.orderRevenue)} hint={`${money(stats.orderRevenueMonth)} this month · delivered orders`} />
            <Stat label="Membership revenue" value={money(stats.memberRevenue)} hint={`${money(stats.memberRevenueMonth)} this month · verified`} />
          </>
        )}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-5">
        {store && (
          <div className="lg:col-span-3">
            <Card title="Recent orders" actions={<Link href="/admin/orders" className="text-xs text-muted hover:text-ink">View all →</Link>} className="[&>div:last-child]:p-0">
              <Table minWidth={480} bare>
                <thead>
                  <tr>
                    <Th>Order</Th>
                    <Th>Customer</Th>
                    <Th>Total</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.length === 0 && <EmptyRow colSpan={4}>No orders yet.</EmptyRow>}
                  {recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-canvas-alt/40">
                      <Td>
                        <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs hover:text-accent">
                          {o.orderNumber}
                        </Link>
                        <p className="text-xs text-muted">{formatDate(o.createdAt, { dateStyle: "medium" })}</p>
                      </Td>
                      <Td>{o.customerName}</Td>
                      <Td>{formatMoney(o.total, o.currency)}</Td>
                      <Td>
                        <Badge tone={ORDER_STATUS_TONE[o.status]}>{humanize(o.status)}</Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </Card>
          </div>
        )}
        {members && (
          <div className="space-y-6 lg:col-span-2">
            <Card title="Recent subscribers" actions={<Link href="/admin/subscribers" className="text-xs text-muted hover:text-ink">View all →</Link>}>
              {recentSubscribers.length === 0 ? (
                <p className="text-sm text-muted">No subscribers yet.</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {recentSubscribers.map((s) => (
                    <li key={s.id} className="flex justify-between gap-4 py-2.5">
                      <span className="truncate">{s.email}</span>
                      <span className="shrink-0 text-xs text-muted">{formatDate(s.createdAt, { month: "short", day: "numeric" })}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Membership activity" actions={<Link href="/admin/members" className="text-xs text-muted hover:text-ink">View all →</Link>}>
              {recentMembers.length === 0 ? (
                <p className="text-sm text-muted">No memberships yet.</p>
              ) : (
                <ul className="divide-y divide-line text-sm">
                  {recentMembers.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-4 py-2.5">
                      <Link href={`/admin/members/${m.memberId}`} className="truncate hover:text-accent">
                        {m.member.name}
                        <span className="block text-xs text-muted">{m.plan.name}</span>
                      </Link>
                      <Badge tone={MEMBERSHIP_STATUS_TONE[m.status]}>{humanize(m.status)}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
