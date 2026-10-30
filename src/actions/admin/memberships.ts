"use server";

import { invalidate, TAGS } from "@/lib/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { checkbox, emailField, fail, guard, intField, money, ok, optionalText, parseForm, requiredText, slugField, type ActionResult } from "@/lib/action";
import { requireAdmin } from "@/lib/auth/admin";
import { applyPaidPeriod } from "@/lib/memberships";
import { cancelStripeSubscription } from "@/lib/payments/stripe";
import { getSettings } from "@/lib/settings";
import { slugify } from "@/lib/utils";

const planSchema = z.object({
  name: requiredText(80, "Name"),
  slug: slugField,
  description: optionalText(400),
  interval: z.enum(["MONTH", "YEAR"]),
  price: money.refine((v) => v > 0, "Price must be greater than zero"),
  features: z.string().max(3000).optional(),
  highlighted: checkbox,
  isActive: checkbox,
  sortOrder: intField(0, 999).optional(),
});

export async function savePlan(id: string | null, _prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    const { data, error } = parseForm(planSchema, formData);
    if (error) return error;
    const slug = data.slug || slugify(data.name);
    const features = (data.features || "").split("\n").map((f) => f.trim()).filter(Boolean).slice(0, 15);
    const payload = { name: data.name, slug, description: data.description, interval: data.interval, price: data.price, features, highlighted: data.highlighted, isActive: data.isActive, sortOrder: data.sortOrder ?? 0 };
    if (id) await prisma.membershipPlan.update({ where: { id }, data: payload });
    else await prisma.membershipPlan.create({ data: payload });
    invalidate(TAGS.plans);
    return ok(id ? "Plan updated. Existing members keep their current price until renewal." : "Plan created.");
  });
}

export async function deletePlan(id: string): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    const used = await prisma.membership.count({ where: { planId: id } });
    if (used > 0) {
      await prisma.membershipPlan.update({ where: { id }, data: { isActive: false } });
      invalidate(TAGS.plans);
      return ok("This plan has members, so it was deactivated instead of deleted.");
    }
    await prisma.membershipPlan.delete({ where: { id } });
    invalidate(TAGS.plans);
    return ok("Plan deleted.");
  });
}

export async function verifyPayment(paymentId: string): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin("members");
    const payment = await prisma.subscriptionPayment.findUnique({ where: { id: paymentId } });
    if (!payment || payment.status !== "PENDING") return fail("This payment is no longer pending.");
    const membership = await prisma.membership.findUnique({ where: { id: payment.membershipId } });
    if (!membership || membership.status === "CANCELLED") return fail("The membership for this payment was cancelled.");
    const period = await applyPaidPeriod(payment.membershipId);
    await prisma.subscriptionPayment.update({
      where: { id: paymentId },
      data: { status: "PAID", verifiedById: admin.id, verifiedAt: new Date(), periodStart: period.periodStart, periodEnd: period.periodEnd },
    });
    return ok("Payment verified — membership is active.");
  });
}

export async function rejectPayment(paymentId: string): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin("members");
    const res = await prisma.subscriptionPayment.updateMany({ where: { id: paymentId, status: "PENDING" }, data: { status: "REJECTED", verifiedById: admin.id, verifiedAt: new Date() } });
    return res.count ? ok("Payment rejected. The member can submit a new reference.") : fail("This payment is no longer pending.");
  });
}

const activateSchema = z.object({
  email: emailField,
  planId: z.string().min(1, "Choose a plan"),
  periods: intField(1, 36),
  amount: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().min(0).optional()),
  note: optionalText(300),
});

/** Admin grants or extends a membership (e.g. comp, gift, or payment received offline). */
export async function manuallyActivateMembership(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const admin = await requireAdmin("members");
    const { data, error } = parseForm(activateSchema, formData);
    if (error) return error;
    const member = await prisma.member.findUnique({ where: { email: data.email } });
    if (!member) return fail("No member account uses this email. Ask them to register first.", { email: ["Member not found"] });
    const plan = await prisma.membershipPlan.findUnique({ where: { id: data.planId } });
    if (!plan) return fail("Plan not found.");

    const active = await prisma.membership.findFirst({ where: { memberId: member.id, status: "ACTIVE", currentPeriodEnd: { gt: new Date() } } });
    if (active && active.provider === "STRIPE") return fail("This member has an active Stripe subscription. Manage it in Stripe or cancel it first.");
    const membership =
      active ??
      (await prisma.membership.findFirst({ where: { memberId: member.id, status: "PENDING_PAYMENT", provider: "MANUAL" } })) ??
      (await prisma.membership.create({ data: { memberId: member.id, planId: plan.id, provider: "MANUAL" } }));

    if (membership.planId !== plan.id) await prisma.membership.update({ where: { id: membership.id }, data: { planId: plan.id } });
    const period = await applyPaidPeriod(membership.id, { periods: data.periods });
    const settings = await getSettings();
    await prisma.subscriptionPayment.create({
      data: {
        membershipId: membership.id,
        memberId: member.id,
        amount: data.amount ?? 0,
        currency: settings.currency,
        provider: "MANUAL",
        status: "PAID",
        reference: "Manual activation",
        notes: data.note,
        periodStart: period.periodStart,
        periodEnd: period.periodEnd,
        verifiedById: admin.id,
        verifiedAt: new Date(),
      },
    });
    return ok(`Membership active until ${period.periodEnd.toLocaleDateString("en-US", { dateStyle: "medium" })}.`);
  });
}

export async function adminCancelMembership(membershipId: string, immediate: boolean): Promise<ActionResult> {
  return guard(async () => {
    await requireAdmin("members");
    const membership = await prisma.membership.findUnique({ where: { id: membershipId } });
    if (!membership) return fail("Membership not found.");
    if (membership.status === "CANCELLED" || membership.status === "EXPIRED") return fail("This membership is not active.");
    if (membership.provider === "STRIPE" && membership.stripeSubscriptionId) {
      await cancelStripeSubscription(membership.stripeSubscriptionId, !immediate);
    }
    if (immediate || membership.status === "PENDING_PAYMENT") {
      await prisma.$transaction([
        prisma.membership.update({ where: { id: membershipId }, data: { status: "CANCELLED", cancelledAt: new Date(), currentPeriodEnd: membership.status === "ACTIVE" ? new Date() : membership.currentPeriodEnd } }),
        prisma.subscriptionPayment.updateMany({ where: { membershipId, status: "PENDING" }, data: { status: "REJECTED", notes: "Membership cancelled by admin" } }),
      ]);
      return ok("Membership cancelled immediately.");
    }
    await prisma.membership.update({ where: { id: membershipId }, data: { cancelAtPeriodEnd: true } });
    return ok("Membership will end at the close of the current period.");
  });
}
