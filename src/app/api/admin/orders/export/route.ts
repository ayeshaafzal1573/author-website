import type { NextRequest } from "next/server";
import { can, getCurrentAdmin } from "@/lib/auth/admin";
import { csvResponse, toCsv } from "@/lib/csv";
import { prisma } from "@/lib/db";
import { orderWhere } from "@/lib/admin-queries";

export async function GET(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin || !can(admin.role, "store")) return new Response("Forbidden", { status: 403 });
  const params = request.nextUrl.searchParams;
  const orders = await prisma.order.findMany({
    where: orderWhere(params.get("q") || "", params.get("status") || ""),
    orderBy: { createdAt: "desc" },
    include: { items: true },
    take: 10_000,
  });
  const csv = toCsv(
    ["Order number", "Date", "Status", "Customer", "Email", "Phone", "Address", "City", "Items", "Quantity", "Subtotal", "Shipping", "Total", "Currency", "Payment", "Notes"],
    orders.map((o) => [
      o.orderNumber,
      o.createdAt,
      o.status,
      o.customerName,
      o.email,
      o.phone,
      o.address,
      o.city,
      o.items.map((i) => `${i.title} x${i.quantity}`).join("; "),
      o.items.reduce((n, i) => n + i.quantity, 0),
      o.subtotal.toString(),
      o.shippingFee.toString(),
      o.total.toString(),
      o.currency,
      o.paymentMethod,
      o.notes,
    ]),
  );
  return csvResponse(`orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
}
