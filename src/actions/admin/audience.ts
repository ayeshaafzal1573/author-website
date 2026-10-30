"use server";

import { randomBytes } from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { emailField, fail, guard, ok, optionalText, parseForm, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";

export async function setSubscriberStatus(id: string, status: "SUBSCRIBED" | "UNSUBSCRIBED"): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    await prisma.subscriber.update({ where: { id }, data: { status } });
    return ok(status === "SUBSCRIBED" ? "Subscriber re-activated." : "Subscriber unsubscribed.");
  });
}

export async function deleteSubscriber(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    await prisma.subscriber.delete({ where: { id } });
    return ok("Subscriber deleted.");
  });
}

const addSchema = z.object({ email: emailField, name: optionalText(120) });

export async function addSubscriber(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    const { data, error } = parseForm(addSchema, formData);
    if (error) return error;
    if (await prisma.subscriber.findUnique({ where: { email: data.email } })) return fail("This email is already on the list.", { email: ["Already subscribed"] });
    await prisma.subscriber.create({ data: { email: data.email, name: data.name, source: "admin", unsubscribeToken: randomBytes(18).toString("base64url") } });
    return ok("Subscriber added.");
  });
}

export async function setMessageRead(id: string, isRead: boolean): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    await prisma.contactMessage.update({ where: { id }, data: { isRead } });
    return ok(isRead ? "Marked as read." : "Marked as unread.");
  });
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    await prisma.contactMessage.delete({ where: { id } });
    return ok("Message deleted.");
  });
}
