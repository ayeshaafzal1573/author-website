"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { emailField, fail, guard, isUniqueViolation, ok, optionalText, parseForm, requiredText, type ActionResult } from "@/lib/action";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { generateAccessToken, generateOrderNumber } from "@/lib/orders";
import { toNumber } from "@/lib/utils";

const newsletterSchema = z.object({
  email: emailField,
  name: optionalText(120),
  source: optionalText(40),
  company: z.string().optional(),
});

export async function subscribeToNewsletter(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(newsletterSchema, formData);
    if (error) return error;
    if (data.company) return ok("Thank you for subscribing."); // honeypot
    if (!(await rateLimit("newsletter", 8, 60 * 60 * 1000)).ok) return fail("Too many attempts. Please try again later.");

    const existing = await prisma.subscriber.findUnique({ where: { email: data.email } });
    if (existing?.status === "SUBSCRIBED") return ok("You're already on the list — thank you.");
    if (existing) {
      await prisma.subscriber.update({ where: { id: existing.id }, data: { status: "SUBSCRIBED", source: data.source } });
    } else {
      await prisma.subscriber.create({
        data: { email: data.email, name: data.name, source: data.source, unsubscribeToken: randomBytes(18).toString("base64url") },
      });
    }
    return ok("Thank you for subscribing. Welcome aboard.");
  });
}

const contactSchema = z.object({
  name: requiredText(120, "Name"),
  email: emailField,
  subject: optionalText(200),
  message: requiredText(5000, "Message"),
  company: z.string().optional(),
});

export async function sendContactMessage(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(contactSchema, formData);
    if (error) return error;
    if (data.company) return ok("Thank you — your message has been sent.");
    if (!(await rateLimit("contact", 5, 60 * 60 * 1000)).ok) return fail("Too many messages. Please try again later.");
    await prisma.contactMessage.create({ data: { name: data.name, email: data.email, subject: data.subject, message: data.message } });
    return ok("Thank you — your message has been sent. I'll reply as soon as I can.");
  });
}

const orderSchema = z.object({
  items: z
    .string()
    .transform((raw, ctx) => {
      try {
        return JSON.parse(raw);
      } catch {
        ctx.addIssue({ code: "custom", message: "Your cart is invalid." });
        return z.NEVER;
      }
    })
    .pipe(
      z
        .array(z.object({ id: z.string().min(1).max(40), quantity: z.number().int().min(1).max(20, "For orders above 20 copies, please contact us") }))
        .min(1, "Your cart is empty.")
        .max(20),
    ),
  name: requiredText(120, "Name"),
  email: emailField,
  phone: z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : ""),
    z.string().min(7, "Enter a valid phone number").max(30).regex(/^[0-9+()\-\s]+$/, "Enter a valid phone number"),
  ),
  address: requiredText(400, "Address"),
  city: requiredText(100, "City"),
  notes: optionalText(1000),
});

class OrderError extends Error {}

/** Places a cash-on-delivery order for every item in the cart. Prices and stock always come from the database. */
export async function placeOrder(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(orderSchema, formData);
    if (error) return error;
    if (!(await rateLimit("order", 10, 60 * 60 * 1000)).ok) return fail("Too many orders from this connection. Please try again later.");

    // Merge duplicate lines.
    const lines = new Map<string, number>();
    for (const item of data.items) lines.set(item.id, (lines.get(item.id) ?? 0) + item.quantity);

    const settings = await getSettings();
    try {
      const order = await prisma.$transaction(async (tx) => {
        const books = await tx.book.findMany({ where: { id: { in: [...lines.keys()] }, isPublished: true } });
        const items = [];
        for (const [id, quantity] of lines) {
          const book = books.find((b) => b.id === id);
          if (!book || !book.purchasable) throw new OrderError("One of the books in your cart is no longer available. Please review your cart.");
          // Atomic stock reservation — fails if another order took the last copies.
          const reserved = await tx.book.updateMany({ where: { id, stock: { gte: quantity } }, data: { stock: { decrement: quantity } } });
          if (reserved.count === 0) {
            throw new OrderError(book.stock > 0 ? `Only ${book.stock} cop${book.stock === 1 ? "y" : "ies"} of “${book.title}” left.` : `Sorry, “${book.title}” has just sold out.`);
          }
          const unitPrice = toNumber(book.price);
          items.push({ bookId: id, title: book.title, unitPrice, quantity, lineTotal: unitPrice * quantity });
        }
        const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
        const shippingFee = settings.shippingFee;

        const customer = await tx.customer.upsert({
          where: { email: data.email },
          create: { name: data.name, email: data.email, phone: data.phone, address: data.address, city: data.city },
          update: { name: data.name, phone: data.phone, address: data.address, city: data.city },
        });

        return tx.order.create({
          data: {
            orderNumber: generateOrderNumber(),
            accessToken: generateAccessToken(),
            customerId: customer.id,
            currency: settings.currency,
            subtotal,
            shippingFee,
            total: subtotal + shippingFee,
            customerName: data.name,
            email: data.email,
            phone: data.phone,
            address: data.address,
            city: data.city,
            notes: data.notes,
            items: { create: items },
            events: { create: { status: "PENDING", note: "Order placed (cash on delivery)" } },
          },
        });
      });
      invalidate(TAGS.books);
      return ok("Your order has been placed.", { redirectTo: `/orders/${order.orderNumber}?token=${order.accessToken}` });
    } catch (e) {
      if (e instanceof OrderError) return fail(e.message);
      if (isUniqueViolation(e)) return fail("Please submit your order again.");
      throw e;
    }
  });
}

/** Current price/stock for books in a visitor's cart (the cart itself lives in their browser). */
export async function refreshCart(ids: string[]) {
  const safe = ids.filter((id) => typeof id === "string" && id.length <= 40).slice(0, 30);
  if (!safe.length) return [];
  const books = await prisma.book.findMany({
    where: { id: { in: safe }, isPublished: true },
    select: { id: true, slug: true, title: true, price: true, stock: true, purchasable: true, coverImageUrl: true, author: { select: { name: true } } },
  });
  return books.map((b) => ({ id: b.id, slug: b.slug, title: b.title, price: toNumber(b.price), stock: b.purchasable ? b.stock : 0, coverImageUrl: b.coverImageUrl, author: b.author?.name ?? null }));
}
