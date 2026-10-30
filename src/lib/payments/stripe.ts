import "server-only";
import Stripe from "stripe";
import { prisma } from "@/lib/db";
import { siteUrl } from "@/lib/utils";

let client: Stripe | null = null;

export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("STRIPE_SECRET_KEY is not configured");
  client ??= new Stripe(key);
  return client;
}

/** Creates a Stripe Checkout session in subscription mode for a pending membership. */
export async function createSubscriptionCheckout(params: {
  membershipId: string;
  member: { id: string; email: string; name: string; stripeCustomerId: string | null };
  plan: { name: string; price: number; interval: "MONTH" | "YEAR"; description: string | null };
  currency: string;
}) {
  const s = stripe();
  let customerId = params.member.stripeCustomerId;
  if (!customerId) {
    const customer = await s.customers.create({
      email: params.member.email,
      name: params.member.name,
      metadata: { memberId: params.member.id },
    });
    customerId = customer.id;
    await prisma.member.update({ where: { id: params.member.id }, data: { stripeCustomerId: customerId } });
  }

  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: params.membershipId,
    metadata: { membershipId: params.membershipId },
    subscription_data: { metadata: { membershipId: params.membershipId } },
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: params.currency.toLowerCase(),
          unit_amount: Math.round(params.plan.price * 100),
          recurring: { interval: params.plan.interval === "YEAR" ? "year" : "month" },
          product_data: { name: params.plan.name, description: params.plan.description || undefined },
        },
      },
    ],
    success_url: siteUrl("/account?checkout=success"),
    cancel_url: siteUrl("/membership?checkout=cancelled"),
  });
  return session.url;
}

export async function cancelStripeSubscription(subscriptionId: string, atPeriodEnd = true) {
  if (atPeriodEnd) {
    await stripe().subscriptions.update(subscriptionId, { cancel_at_period_end: true });
  } else {
    await stripe().subscriptions.cancel(subscriptionId);
  }
}

export async function resumeStripeSubscription(subscriptionId: string) {
  await stripe().subscriptions.update(subscriptionId, { cancel_at_period_end: false });
}

function invoiceSubscriptionId(invoice: Stripe.Invoice): string | null {
  const fromParent = invoice.parent?.subscription_details?.subscription;
  if (fromParent) return typeof fromParent === "string" ? fromParent : fromParent.id;
  return null;
}

/** Handles verified webhook events. Idempotent: replays of the same invoice are ignored. */
export async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const membershipId = session.metadata?.membershipId || session.client_reference_id;
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      if (membershipId && subscriptionId) {
        await prisma.membership.updateMany({
          where: { id: membershipId },
          data: { stripeSubscriptionId: subscriptionId, provider: "STRIPE" },
        });
      }
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object;
      const subscriptionId = invoiceSubscriptionId(invoice);
      if (!subscriptionId || !invoice.id) break;
      const membership =
        (await prisma.membership.findUnique({ where: { stripeSubscriptionId: subscriptionId } })) ??
        (await findMembershipFromSubscription(subscriptionId));
      if (!membership) break;
      const existing = await prisma.subscriptionPayment.findUnique({ where: { stripeInvoiceId: invoice.id } });
      if (existing) break;

      const line = invoice.lines.data[0];
      const periodStart = new Date((line?.period.start ?? invoice.period_start) * 1000);
      const periodEnd = new Date((line?.period.end ?? invoice.period_end) * 1000);
      await prisma.$transaction([
        prisma.membership.update({
          where: { id: membership.id },
          data: {
            status: "ACTIVE",
            provider: "STRIPE",
            stripeSubscriptionId: subscriptionId,
            currentPeriodStart: membership.currentPeriodStart ?? periodStart,
            currentPeriodEnd: periodEnd,
          },
        }),
        prisma.subscriptionPayment.create({
          data: {
            membershipId: membership.id,
            memberId: membership.memberId,
            amount: invoice.amount_paid / 100,
            currency: invoice.currency.toUpperCase(),
            provider: "STRIPE",
            status: "PAID",
            reference: invoice.number,
            stripeInvoiceId: invoice.id,
            periodStart,
            periodEnd,
            verifiedAt: new Date(),
          },
        }),
      ]);
      break;
    }
    case "customer.subscription.updated": {
      const sub = event.data.object;
      await prisma.membership.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: { cancelAtPeriodEnd: sub.cancel_at_period_end },
      });
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await prisma.membership.updateMany({
        where: { stripeSubscriptionId: sub.id },
        data: { status: "CANCELLED", cancelledAt: new Date(), cancelAtPeriodEnd: false },
      });
      break;
    }
  }
}

async function findMembershipFromSubscription(subscriptionId: string) {
  const sub = await stripe().subscriptions.retrieve(subscriptionId);
  const membershipId = sub.metadata?.membershipId;
  return membershipId ? prisma.membership.findUnique({ where: { id: membershipId } }) : null;
}
