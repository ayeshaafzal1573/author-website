import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { formatDateTime, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmation", robots: { index: false } };

const STATUS_COPY: Record<string, string> = {
  PENDING: "Received — awaiting confirmation",
  CONFIRMED: "Confirmed",
  PROCESSING: "Being prepared",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

function tokenMatches(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export default async function OrderConfirmationPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ token?: string }> }) {
  const [{ number }, { token }] = await Promise.all([params, searchParams]);
  const order = await prisma.order.findUnique({ where: { orderNumber: number }, include: { items: true } });
  // The access token keeps order details private to the customer who placed it.
  if (!order || !token || !tokenMatches(token, order.accessToken)) notFound();

  return (
    <div className="container-narrow pb-24 pt-16 md:pt-24">
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-accent text-xl text-accent">✓</span>
        <p className="eyebrow mt-8">Thank you, {order.customerName.split(" ")[0]}</p>
        <h1 className="display-lg mt-4">Your order is placed</h1>
        <p className="mt-5 text-muted">Please keep your order number for reference. We&rsquo;ll be in touch to confirm delivery.</p>
        <p className="mt-8 inline-block border border-line bg-paper px-6 py-3 font-mono text-lg tracking-wider" style={{ borderRadius: "var(--radius)" }}>
          {order.orderNumber}
        </p>
      </div>

      <div className="mt-14 border border-line bg-paper p-7 sm:p-9" style={{ borderRadius: "var(--radius)" }}>
        <div className="flex flex-wrap justify-between gap-4 border-b border-line pb-5 text-sm">
          <span className="text-muted">Placed {formatDateTime(order.createdAt)}</span>
          <span>
            Status: <strong className="font-medium">{STATUS_COPY[order.status]}</strong>
          </span>
        </div>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-6 py-5">
              <span>
                <span className="font-serif text-lg">{item.title}</span>
                <span className="text-muted"> × {item.quantity}</span>
              </span>
              <span>{formatMoney(item.lineTotal, order.currency)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-line pt-5 text-sm">
          <div className="flex justify-between text-muted">
            <dt>Subtotal</dt>
            <dd>{formatMoney(order.subtotal, order.currency)}</dd>
          </div>
          <div className="flex justify-between text-muted">
            <dt>Shipping</dt>
            <dd>{formatMoney(order.shippingFee, order.currency)}</dd>
          </div>
          <div className="flex justify-between pt-2 font-serif text-xl">
            <dt>Total due on delivery</dt>
            <dd>{formatMoney(order.total, order.currency)}</dd>
          </div>
        </dl>
        <div className="mt-8 grid gap-6 border-t border-line pt-6 text-sm sm:grid-cols-2">
          <div>
            <p className="field-label">Deliver to</p>
            <p>{order.customerName}</p>
            <p className="text-muted">{order.address}</p>
            <p className="text-muted">{order.city}</p>
          </div>
          <div>
            <p className="field-label">Contact</p>
            <p>{order.email}</p>
            <p className="text-muted">{order.phone}</p>
            <p className="mt-3 text-muted">Payment: cash on delivery</p>
          </div>
        </div>
      </div>
      <div className="mt-12 text-center">
        <Link href="/books" className="btn-secondary">
          Continue browsing
        </Link>
      </div>
    </div>
  );
}
