"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, guard, ok, optionalText, parseForm, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { ORDER_STATUSES } from "@/lib/orders";

const statusSchema = z.object({ status: z.enum(ORDER_STATUSES), note: optionalText(500) });

class StockError extends Error {}

/** Changes order status. Cancelling returns stock; reinstating a cancelled order reserves it again. */
export async function updateOrderStatus(orderId: string, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin("store");
    const { data, error } = parseForm(statusSchema, formData);
    if (error) return error;

    try {
      await prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
        if (!order) throw new StockError("Order not found.");
        if (order.status === data.status && !data.note) throw new StockError("The order already has this status.");

        const cancelling = data.status === "CANCELLED" && order.status !== "CANCELLED";
        const reinstating = order.status === "CANCELLED" && data.status !== "CANCELLED";

        for (const item of order.items) {
          if (!item.bookId) continue;
          if (cancelling) {
            await tx.book.updateMany({ where: { id: item.bookId }, data: { stock: { increment: item.quantity } } });
          } else if (reinstating) {
            const res = await tx.book.updateMany({ where: { id: item.bookId, stock: { gte: item.quantity } }, data: { stock: { decrement: item.quantity } } });
            if (res.count === 0) throw new StockError(`Not enough stock of “${item.title}” to reinstate this order.`);
          }
        }

        await tx.order.update({ where: { id: orderId }, data: { status: data.status } });
        await tx.orderStatusEvent.create({ data: { orderId, status: data.status, note: data.note, adminUserId: admin.id } });
      });
    } catch (e) {
      if (e instanceof StockError) return fail(e.message);
      throw e;
    }
    invalidate(TAGS.books);
    return ok("Order updated.");
  });
}
