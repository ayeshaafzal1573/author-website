import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderStatusForm } from "@/components/admin/order-status-form";
import { AdminHeader, Badge, Card, ORDER_STATUS_TONE, humanize } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/utils";

export const metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage("store");
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: { include: { book: { select: { id: true, stock: true, slug: true } } } },
      events: { orderBy: { createdAt: "desc" }, include: { adminUser: { select: { name: true } } } },
      customer: { include: { _count: { select: { orders: true } } } },
    },
  });
  if (!order) notFound();

  return (
    <>
      <AdminHeader title={order.orderNumber} description={`Placed ${formatDateTime(order.createdAt)}`} back={{ href: "/admin/orders", label: "Orders" }} actions={<Badge tone={ORDER_STATUS_TONE[order.status]}>{humanize(order.status)}</Badge>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Items">
            <ul className="divide-y divide-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    {item.book ? (
                      <Link href={`/admin/books/${item.book.id}`} className="font-medium hover:text-accent">
                        {item.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{item.title}</span>
                    )}
                    <p className="text-xs text-muted">
                      {formatMoney(item.unitPrice, order.currency)} × {item.quantity}
                      {item.book ? ` · ${item.book.stock} in stock` : " · book deleted"}
                    </p>
                  </div>
                  <span>{formatMoney(item.lineTotal, order.currency)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
              <div className="flex justify-between text-muted">
                <dt>Subtotal</dt>
                <dd>{formatMoney(order.subtotal, order.currency)}</dd>
              </div>
              <div className="flex justify-between text-muted">
                <dt>Shipping</dt>
                <dd>{formatMoney(order.shippingFee, order.currency)}</dd>
              </div>
              <div className="flex justify-between font-medium">
                <dt>Total (cash on delivery)</dt>
                <dd>{formatMoney(order.total, order.currency)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Customer">
            <div className="grid gap-6 text-sm sm:grid-cols-2">
              <div>
                <p className="field-label">Contact</p>
                <p className="font-medium">{order.customerName}</p>
                <a href={`mailto:${order.email}`} className="block hover:text-accent">
                  {order.email}
                </a>
                <a href={`tel:${order.phone.replace(/\s/g, "")}`} className="block hover:text-accent">
                  {order.phone}
                </a>
                <p className="mt-2 text-xs text-muted">
                  {order.customer._count.orders} order{order.customer._count.orders === 1 ? "" : "s"} from this customer ·{" "}
                  <Link href={`/admin/orders?q=${encodeURIComponent(order.email)}`} className="underline">
                    view all
                  </Link>
                </p>
              </div>
              <div>
                <p className="field-label">Shipping address</p>
                <p className="whitespace-pre-line">{order.address}</p>
                <p>{order.city}</p>
              </div>
            </div>
            {order.notes && (
              <div className="mt-5 bg-canvas-alt p-4 text-sm">
                <p className="field-label">Customer notes</p>
                <p className="whitespace-pre-line">{order.notes}</p>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Update status">
            <OrderStatusForm orderId={order.id} status={order.status} />
          </Card>
          <Card title="History">
            <ol className="space-y-4 text-sm">
              {order.events.map((e) => (
                <li key={e.id} className="border-l border-line pl-4">
                  <Badge tone={ORDER_STATUS_TONE[e.status]}>{humanize(e.status)}</Badge>
                  {e.note && <p className="mt-1">{e.note}</p>}
                  <p className="mt-1 text-xs text-muted">
                    {formatDateTime(e.createdAt)}
                    {e.adminUser ? ` · ${e.adminUser.name}` : " · customer"}
                  </p>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </>
  );
}
