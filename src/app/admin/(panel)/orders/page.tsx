import Link from "next/link";
import { AdminHeader, Badge, EmptyRow, FilterBar, ORDER_STATUS_TONE, Table, Td, Th, humanize } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import { orderWhere } from "@/lib/admin-queries";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { ORDER_STATUSES } from "@/lib/orders";
import { firstParam, formatDateTime, formatMoney, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Orders" };
const PER_PAGE = 25;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdminPage("store");
  const params = await searchParams;
  const q = firstParam(params.q);
  const status = firstParam(params.status);
  const page = parsePage(params.page);
  const where = orderWhere(q, status);

  const [total, orders, counts] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE, include: { items: { select: { quantity: true } } } }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countFor = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const exportQs = new URLSearchParams({ ...(q ? { q } : {}), ...(status ? { status } : {}) }).toString();

  return (
    <>
      <AdminHeader
        title="Orders"
        description="Cash-on-delivery orders from the bookshop."
        actions={
          <a href={`/api/admin/orders/export${exportQs ? `?${exportQs}` : ""}`} className="btn-secondary">
            Export CSV
          </a>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2 text-xs">
        <Link href="/admin/orders" className={`rounded-full border px-3 py-1.5 ${!status ? "border-ink bg-ink text-canvas" : "border-line bg-paper hover:border-ink"}`}>
          All
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className={`rounded-full border px-3 py-1.5 ${status === s ? "border-ink bg-ink text-canvas" : "border-line bg-paper hover:border-ink"}`}>
            {humanize(s)} <span className="opacity-60">{countFor(s)}</span>
          </Link>
        ))}
      </div>
      <FilterBar action="/admin/orders" q={q} placeholder="Order number, name, email, phone…">
        {status && <input type="hidden" name="status" value={status} />}
      </FilterBar>
      <Table minWidth={820}>
        <thead>
          <tr>
            <Th>Order</Th>
            <Th>Customer</Th>
            <Th>City</Th>
            <Th>Items</Th>
            <Th>Total</Th>
            <Th>Status</Th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 && <EmptyRow colSpan={6}>{q || status ? "No orders match." : "No orders yet."}</EmptyRow>}
          {orders.map((o) => (
            <tr key={o.id} className="hover:bg-canvas-alt/40">
              <Td>
                <Link href={`/admin/orders/${o.id}`} className="font-mono text-xs hover:text-accent">
                  {o.orderNumber}
                </Link>
                <p className="text-xs text-muted">{formatDateTime(o.createdAt)}</p>
              </Td>
              <Td>
                {o.customerName}
                <p className="text-xs text-muted">{o.phone}</p>
              </Td>
              <Td className="text-muted">{o.city}</Td>
              <Td>{o.items.reduce((n, i) => n + i.quantity, 0)}</Td>
              <Td className="whitespace-nowrap">{formatMoney(o.total, o.currency)}</Td>
              <Td>
                <Badge tone={ORDER_STATUS_TONE[o.status]}>{humanize(o.status)}</Badge>
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/orders" params={{ q, status }} />
      </div>
    </>
  );
}
