"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { emailField, fail, guard, ok, parseForm, passwordField, requiredText, type ActionResult } from "@/lib/action";
import { burnPasswordCheck, hashPassword, verifyPassword } from "@/lib/auth/password";
import { clearSessionCache, createSession, destroySession } from "@/lib/auth/session";
import { getCurrentMember } from "@/lib/auth/member";
import { rateLimit, resetRateLimit, clientIp } from "@/lib/rate-limit";
import { activePaymentProvider, getSettings } from "@/lib/settings";
import { getActiveMembership } from "@/lib/memberships";
import { cancelStripeSubscription, createSubscriptionCheckout, resumeStripeSubscription } from "@/lib/payments/stripe";
import { toNumber } from "@/lib/utils";

function safeNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

const registerSchema = z.object({
  name: requiredText(120, "Name"),
  email: emailField,
  password: passwordField,
});

export async function registerMember(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(registerSchema, formData);
    if (error) return error;
    if (!(await rateLimit("register", 5, 60 * 60 * 1000)).ok) return fail("Too many attempts. Please try again later.");
    const existing = await prisma.member.findUnique({ where: { email: data.email } });
    if (existing) return fail("An account with this email already exists. Please sign in.", { email: ["An account with this email already exists"] });
    const member = await prisma.member.create({ data: { name: data.name, email: data.email, passwordHash: await hashPassword(data.password) } });
    await createSession("member", member.id);
    return ok("Welcome! Your account has been created.", { redirectTo: safeNext(formData.get("next")) });
  });
}

const loginSchema = z.object({ email: emailField, password: z.string().min(1, "Enter your password").max(200) });

export async function loginMember(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const { data, error } = parseForm(loginSchema, formData);
    if (error) return error;
    const key = `${await clientIp()}:${data.email}`;
    if (!(await rateLimit("member-login", 8, 15 * 60 * 1000, key)).ok) return fail("Too many sign-in attempts. Please wait 15 minutes.");
    const member = await prisma.member.findUnique({ where: { email: data.email } });
    if (!member) {
      await burnPasswordCheck(data.password);
      return fail("Incorrect email or password.");
    }
    if (!(await verifyPassword(data.password, member.passwordHash))) return fail("Incorrect email or password.");
    resetRateLimit("member-login", key);
    await createSession("member", member.id);
    return ok("Welcome back.", { redirectTo: safeNext(formData.get("next")) });
  });
}

export async function logoutMember() {
  await destroySession("member");
  redirect("/");
}

const profileSchema = z.object({ name: requiredText(120, "Name") });

export async function updateMemberProfile(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return fail("Please sign in again.");
    const { data, error } = parseForm(profileSchema, formData);
    if (error) return error;
    await prisma.member.update({ where: { id: member.id }, data: { name: data.name } });
    clearSessionCache();
    return ok("Profile updated.");
  });
}

const passwordSchema = z
  .object({ current: z.string().min(1, "Enter your current password"), password: passwordField, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Passwords do not match", path: ["confirm"] });

export async function changeMemberPassword(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return fail("Please sign in again.");
    const { data, error } = parseForm(passwordSchema, formData);
    if (error) return error;
    const record = await prisma.member.findUniqueOrThrow({ where: { id: member.id } });
    if (!(await verifyPassword(data.current, record.passwordHash))) return fail("Your current password is incorrect.", { current: ["Incorrect password"] });
    await prisma.member.update({ where: { id: member.id }, data: { passwordHash: await hashPassword(data.password) } });
    return ok("Password changed.");
  });
}

/** Starts a membership. Stripe → hosted checkout. Manual → pending membership awaiting payment proof. */
export async function startMembership(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return ok(undefined, { redirectTo: "/account/register?next=/membership" });
    const planId = String(formData.get("planId") || "");
    const plan = await prisma.membershipPlan.findFirst({ where: { id: planId, isActive: true } });
    if (!plan) return fail("This plan is no longer available.");
    if (await getActiveMembership(member.id)) return fail("You already have an active membership.");

    const provider = await activePaymentProvider();
    const pending =
      (await prisma.membership.findFirst({ where: { memberId: member.id, planId: plan.id, status: "PENDING_PAYMENT" } })) ??
      (await prisma.membership.create({ data: { memberId: member.id, planId: plan.id, provider: provider === "stripe" ? "STRIPE" : "MANUAL" } }));

    // Only one pending plan at a time.
    await prisma.membership.updateMany({
      where: { memberId: member.id, status: "PENDING_PAYMENT", NOT: { id: pending.id } },
      data: { status: "CANCELLED", cancelledAt: new Date() },
    });

    if (provider === "stripe") {
      const settings = await getSettings();
      const url = await createSubscriptionCheckout({
        membershipId: pending.id,
        member,
        plan: { name: plan.name, price: toNumber(plan.price), interval: plan.interval, description: plan.description },
        currency: settings.currency,
      });
      if (!url) return fail("Could not start checkout. Please try again.");
      return ok(undefined, { redirectTo: url });
    }
    return ok("Membership reserved — complete payment to activate it.", { redirectTo: "/account#membership" });
  });
}

const paymentSchema = z.object({
  membershipId: z.string().min(1),
  reference: requiredText(120, "Payment reference"),
  notes: z.string().max(500).optional(),
});

/** Manual payments: member submits a transfer reference; an admin verifies it. Used for first payment and renewals. */
export async function submitPaymentReference(_prev: ActionResult | null, formData: FormData): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return fail("Please sign in again.");
    const { data, error } = parseForm(paymentSchema, formData);
    if (error) return error;
    const membership = await prisma.membership.findFirst({
      where: { id: data.membershipId, memberId: member.id, provider: "MANUAL", status: { in: ["PENDING_PAYMENT", "ACTIVE", "EXPIRED"] } },
      include: { plan: true },
    });
    if (!membership) return fail("Membership not found.");
    const awaiting = await prisma.subscriptionPayment.findFirst({ where: { membershipId: membership.id, status: "PENDING" } });
    if (awaiting) return fail("A payment is already awaiting verification for this membership.");
    const settings = await getSettings();
    await prisma.subscriptionPayment.create({
      data: {
        membershipId: membership.id,
        memberId: member.id,
        amount: membership.plan.price,
        currency: settings.currency,
        provider: "MANUAL",
        status: "PENDING",
        reference: data.reference,
        notes: data.notes || null,
      },
    });
    return ok("Thank you. Your payment has been submitted and will be verified shortly.");
  });
}

export async function cancelMyMembership(membershipId: string): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return fail("Please sign in again.");
    const membership = await prisma.membership.findFirst({ where: { id: membershipId, memberId: member.id } });
    if (!membership) return fail("Membership not found.");

    if (membership.status === "PENDING_PAYMENT") {
      await prisma.$transaction([
        prisma.subscriptionPayment.updateMany({ where: { membershipId, status: "PENDING" }, data: { status: "REJECTED", notes: "Cancelled by member" } }),
        prisma.membership.update({ where: { id: membershipId }, data: { status: "CANCELLED", cancelledAt: new Date() } }),
      ]);
      return ok("Your pending membership has been cancelled.");
    }
    if (membership.status !== "ACTIVE") return fail("This membership is not active.");
    if (membership.provider === "STRIPE" && membership.stripeSubscriptionId) {
      await cancelStripeSubscription(membership.stripeSubscriptionId, true);
    }
    await prisma.membership.update({ where: { id: membershipId }, data: { cancelAtPeriodEnd: true } });
    return ok("Your membership will end at the close of the current period. You keep access until then.");
  });
}

export async function resumeMyMembership(membershipId: string): Promise<ActionResult> {
  return guard(async () => {
    const member = await getCurrentMember();
    if (!member) return fail("Please sign in again.");
    const membership = await prisma.membership.findFirst({ where: { id: membershipId, memberId: member.id, status: "ACTIVE", cancelAtPeriodEnd: true } });
    if (!membership) return fail("Nothing to resume.");
    if (membership.provider === "STRIPE" && membership.stripeSubscriptionId) await resumeStripeSubscription(membership.stripeSubscriptionId);
    await prisma.membership.update({ where: { id: membershipId }, data: { cancelAtPeriodEnd: false } });
    return ok("Welcome back — your membership will continue.");
  });
}
