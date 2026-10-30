import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { ORDER_STATUSES } from "@/lib/orders";

export function orderWhere(q: string, status: string): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if ((ORDER_STATUSES as readonly string[]).includes(status)) where.status = status as (typeof ORDER_STATUSES)[number];
  if (q) {
    where.OR = [
      { orderNumber: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { city: { contains: q, mode: "insensitive" } },
    ];
  }
  return where;
}

export function subscriberWhere(q: string, status: string): Prisma.SubscriberWhereInput {
  const where: Prisma.SubscriberWhereInput = {};
  if (status === "SUBSCRIBED" || status === "UNSUBSCRIBED") where.status = status;
  if (q) where.OR = [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }];
  return where;
}
