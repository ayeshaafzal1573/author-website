import type { Metadata } from "next";
import Link from "next/link";
import { NewsletterForm } from "@/components/site/newsletter-form";
import { PageHeader } from "@/components/site/page-header";
import { PlanButton } from "@/components/site/plan-button";
import { EmptyState } from "@/components/ui/empty-state";
import { ToastOnMount } from "@/components/ui/toast";
import { getCurrentMember } from "@/lib/auth/member";
import { getActivePlans } from "@/lib/content";
import { getActiveMembership } from "@/lib/memberships";
import { activePaymentProvider, getSettings } from "@/lib/settings";
import { cn, formatMoney, toNumber } from "@/lib/utils";
import { z } from "zod";

export const metadata: Metadata = { alternates: { canonical: "/membership" }, title: "Membership", description: "Support independent writing and read the full archive." };

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const { checkout } = await searchParams;
  const [settings, plans, member, provider] = await Promise.all([
    getSettings(),
    getActivePlans(),
    getCurrentMember(),
    activePaymentProvider(),
  ]);
  const active = await getActiveMembership(member?.id);
  const section = settings.sections.find((s) => s.key === "membership");
  const monthly = plans.find((p) => p.interval === "MONTH");

  return (
    <>
      {checkout === "cancelled" && <ToastOnMount message="Checkout was cancelled — you have not been charged." tone="info" />}
      <PageHeader eyebrow="Membership" title={section?.title || "Become a member"} description={section?.subtitle} />
      <div className="container-site pb-24">
        {active && (
          <div className="mb-12 flex flex-col gap-4 border border-accent/50 bg-paper p-6 sm:flex-row sm:items-center sm:justify-between" style={{ borderRadius: "var(--radius)" }}>
            <p>
              You&rsquo;re a member on the <strong className="font-medium">{active.plan.name}</strong> plan. Thank you.
            </p>
            <Link href="/account" className="btn-secondary">
              Manage membership
            </Link>
          </div>
        )}

        {/* Free tier: newsletter */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="flex flex-col border border-line p-8" style={{ borderRadius: "var(--radius)" }}>
            <p className="eyebrow">Free</p>
            <h2 className="display-sm mt-4">Newsletter</h2>
            <p className="mt-4 font-serif text-4xl">{formatMoney(0, settings.currency)}</p>
            <ul className="mt-8 flex-1 space-y-3 text-sm text-muted">
              <li>— Monthly letter with new essays</li>
              <li>— Book news and events</li>
              <li>— All free articles</li>
            </ul>
            <div className="mt-10">
              <NewsletterForm source="membership" />
            </div>
          </div>

          {plans.map((plan) => {
            const features = z.array(z.string()).catch([]).parse(plan.features);
            const price = toNumber(plan.price);
            const saving = plan.interval === "YEAR" && monthly ? Math.round((1 - price / (toNumber(monthly.price) * 12)) * 100) : 0;
            return (
              <div key={plan.id} className={cn("relative flex flex-col border p-8", plan.highlighted ? "border-ink bg-paper" : "border-line")} style={{ borderRadius: "var(--radius)" }}>
                {plan.highlighted && <span className="absolute -top-3 left-8 bg-ink px-3 py-1 text-[0.62rem] uppercase tracking-[0.2em] text-canvas">Recommended</span>}
                <p className="eyebrow">{plan.interval === "YEAR" ? "Yearly" : "Monthly"}</p>
                <h2 className="display-sm mt-4">{plan.name}</h2>
                <p className="mt-4 font-serif text-4xl">
                  {formatMoney(price, settings.currency)}
                  <span className="ml-1 font-sans text-sm text-muted">/ {plan.interval === "YEAR" ? "year" : "month"}</span>
                </p>
                {saving > 0 && <p className="mt-2 text-xs text-accent">Save {saving}% compared to monthly</p>}
                {plan.description && <p className="mt-5 text-sm text-muted">{plan.description}</p>}
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {features.map((f) => (
                    <li key={f} className="flex gap-3">
                      <span className="text-accent">✓</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-10">{active ? <p className="text-center text-sm text-muted">Already a member</p> : <PlanButton planId={plan.id} label={member ? "Choose plan" : "Join now"} highlighted={plan.highlighted} />}</div>
              </div>
            );
          })}
        </div>

        {plans.length === 0 && (
          <div className="mt-10">
            <EmptyState title="Paid memberships are coming soon" description="Subscribe to the free newsletter to be the first to know." />
          </div>
        )}

        <div className="mx-auto mt-16 max-w-2xl text-center text-sm text-muted">
          {provider === "stripe" ? (
            <p>Payments are processed securely by Stripe. Memberships renew automatically and can be cancelled at any time from your account.</p>
          ) : (
            <p>Memberships are paid by bank transfer and activated once the payment is verified. Renew from your account before your period ends — memberships do not renew automatically.</p>
          )}
        </div>
      </div>
    </>
  );
}
