import type { Metadata } from "next";
import Link from "next/link";
import { logoutMember } from "@/actions/member";
import { CancelMembershipButton, PaymentReferenceForm, ResumeMembershipButton } from "@/components/site/account/membership-panel";
import { MemberPasswordForm, MemberProfileForm } from "@/components/site/account/profile-forms";
import { ArticleCard } from "@/components/site/article-card";
import { ToastOnMount } from "@/components/ui/toast";
import { requireMemberPage } from "@/lib/auth/member";
import { listArticles } from "@/lib/content";
import { prisma } from "@/lib/db";
import { syncExpiredMemberships } from "@/lib/memberships";
import { getSettings } from "@/lib/settings";
import { cn, formatDate, formatMoney } from "@/lib/utils";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

const STATUS_LABEL = { PENDING_PAYMENT: "Awaiting payment", ACTIVE: "Active", EXPIRED: "Expired", CANCELLED: "Cancelled" } as const;
const PAYMENT_LABEL = { PENDING: "Awaiting verification", PAID: "Paid", REJECTED: "Rejected", REFUNDED: "Refunded" } as const;

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ checkout?: string }> }) {
  const member = await requireMemberPage();
  const { checkout } = await searchParams;
  await syncExpiredMemberships();

  const [settings, memberships, payments] = await Promise.all([
    getSettings(),
    prisma.membership.findMany({ where: { memberId: member.id }, include: { plan: true }, orderBy: { createdAt: "desc" } }),
    prisma.subscriptionPayment.findMany({ where: { memberId: member.id }, orderBy: { createdAt: "desc" }, take: 20, include: { membership: { include: { plan: true } } } }),
  ]);

  const now = new Date();
  const current = memberships.find((m) => m.status === "ACTIVE" && m.currentPeriodEnd && m.currentPeriodEnd > now) ?? memberships.find((m) => m.status === "PENDING_PAYMENT") ?? memberships[0];
  const isActive = current?.status === "ACTIVE";
  const pendingPayment = current ? payments.find((p) => p.membershipId === current.id && p.status === "PENDING") : undefined;
  const daysLeft = isActive && current?.currentPeriodEnd ? Math.ceil((current.currentPeriodEnd.getTime() - now.getTime()) / 86_400_000) : 0;
  const exclusive = isActive ? await listArticles({ take: 3, where: { visibility: "MEMBERS" } }) : [];

  return (
    <div className="container-site pb-24 pt-14 md:pt-20">
      {checkout === "success" && <ToastOnMount message="Payment received — your membership will be active in a moment." />}
      <div className="flex flex-col gap-6 border-b border-line pb-10 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-4">My account</p>
          <h1 className="display-lg">Hello, {member.name.split(" ")[0]}</h1>
        </div>
        <form action={logoutMember}>
          <button type="submit" className="text-[0.75rem] uppercase tracking-[0.16em] text-muted hover:text-ink">
            Sign out
          </button>
        </form>
      </div>

      <div className="grid gap-16 pt-12 lg:grid-cols-12">
        <div className="space-y-14 lg:col-span-8">
          <section id="membership" className="scroll-mt-28">
            <h2 className="display-sm mb-6">Membership</h2>
            {!current || current.status === "CANCELLED" || current.status === "EXPIRED" ? (
              <div className="border border-line bg-paper p-8" style={{ borderRadius: "var(--radius)" }}>
                {current && (
                  <p className="mb-3 text-sm text-muted">
                    Your {current.plan.name} membership {current.status === "EXPIRED" ? "expired" : "ended"} on {formatDate(current.currentPeriodEnd ?? current.cancelledAt)}.
                  </p>
                )}
                <p className="font-serif text-xl">{current ? "Rejoin to unlock members-only essays again." : "You're not a member yet."}</p>
                <div className="mt-6 flex flex-wrap gap-4">
                  <Link href="/membership" className="btn-primary">
                    View plans
                  </Link>
                </div>
                {current?.status === "EXPIRED" && current.provider === "MANUAL" && !pendingPayment && (
                  <PaymentReferenceForm membershipId={current.id} amount={formatMoney(current.plan.price, settings.currency)} instructions={settings.payments.manualInstructions} cta="Renew" />
                )}
                {pendingPayment && <p className="mt-6 text-sm text-accent">Renewal payment submitted — awaiting verification.</p>}
              </div>
            ) : (
              <div className="border border-line bg-paper p-8" style={{ borderRadius: "var(--radius)" }}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-serif text-2xl">{current.plan.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {formatMoney(current.plan.price, settings.currency)} / {current.plan.interval === "YEAR" ? "year" : "month"} · {current.provider === "STRIPE" ? "Card (auto-renews)" : "Bank transfer"}
                    </p>
                  </div>
                  <span className={cn("px-3 py-1 text-[0.68rem] uppercase tracking-[0.16em]", isActive ? "bg-success/10 text-success" : "bg-accent/15 text-ink")} style={{ borderRadius: "var(--radius)" }}>
                    {current.cancelAtPeriodEnd ? "Ends soon" : STATUS_LABEL[current.status]}
                  </span>
                </div>

                {isActive && current.currentPeriodEnd && (
                  <p className="mt-6 text-sm">
                    {current.cancelAtPeriodEnd ? "Access until" : current.provider === "STRIPE" ? "Renews on" : "Paid through"} <strong className="font-medium">{formatDate(current.currentPeriodEnd)}</strong>
                    <span className="text-muted"> ({daysLeft} day{daysLeft === 1 ? "" : "s"} left)</span>
                  </p>
                )}

                {current.status === "PENDING_PAYMENT" && current.provider === "MANUAL" &&
                  (pendingPayment ? (
                    <p className="mt-6 bg-canvas-alt p-4 text-sm">
                      Payment reference <strong className="font-medium">{pendingPayment.reference}</strong> submitted on {formatDate(pendingPayment.createdAt)} — awaiting verification. Your membership will be activated once confirmed.
                    </p>
                  ) : (
                    <PaymentReferenceForm membershipId={current.id} amount={formatMoney(current.plan.price, settings.currency)} instructions={settings.payments.manualInstructions} cta="Submit payment" />
                  ))}

                {current.status === "PENDING_PAYMENT" && current.provider === "STRIPE" && (
                  <p className="mt-6 text-sm text-muted">
                    Checkout was not completed.{" "}
                    <Link href="/membership" className="text-ink underline underline-offset-4">
                      Try again
                    </Link>
                  </p>
                )}

                {/* Manual renewals: offer within the last 30 days of the period. */}
                {isActive && current.provider === "MANUAL" && !current.cancelAtPeriodEnd && daysLeft <= 30 &&
                  (pendingPayment ? (
                    <p className="mt-6 text-sm text-accent">Renewal payment submitted — awaiting verification.</p>
                  ) : (
                    <PaymentReferenceForm membershipId={current.id} amount={formatMoney(current.plan.price, settings.currency)} instructions={settings.payments.manualInstructions} cta="Renew now" />
                  ))}

                <div className="mt-8 flex flex-wrap gap-6 border-t border-line pt-6">
                  {current.status === "PENDING_PAYMENT" && <CancelMembershipButton membershipId={current.id} pending />}
                  {isActive && !current.cancelAtPeriodEnd && <CancelMembershipButton membershipId={current.id} />}
                  {isActive && current.cancelAtPeriodEnd && <ResumeMembershipButton membershipId={current.id} />}
                </div>
              </div>
            )}
          </section>

          {exclusive.length > 0 && (
            <section>
              <div className="mb-8 flex items-end justify-between">
                <h2 className="display-sm">For members</h2>
                <Link href="/articles" className="text-xs uppercase tracking-[0.16em] hover:text-accent">
                  All essays →
                </Link>
              </div>
              <div className="grid gap-10 sm:grid-cols-3">
                {exclusive.map((a) => (
                  <ArticleCard key={a.id} article={a} />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="display-sm mb-6">Payment history</h2>
            {payments.length === 0 ? (
              <p className="text-sm text-muted">No payments yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead className="border-b border-line text-[0.68rem] uppercase tracking-[0.16em] text-muted">
                    <tr>
                      <th className="py-3 font-normal">Date</th>
                      <th className="py-3 font-normal">Plan</th>
                      <th className="py-3 font-normal">Amount</th>
                      <th className="py-3 font-normal">Reference</th>
                      <th className="py-3 font-normal">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3">{formatDate(p.createdAt, { dateStyle: "medium" })}</td>
                        <td className="py-3">{p.membership.plan.name}</td>
                        <td className="py-3">{formatMoney(p.amount, p.currency)}</td>
                        <td className="py-3 text-muted">{p.reference || "—"}</td>
                        <td className="py-3">{PAYMENT_LABEL[p.status]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-12 lg:col-span-4">
          <section>
            <h2 className="display-sm mb-6">Profile</h2>
            <MemberProfileForm name={member.name} email={member.email} />
          </section>
          <section className="border-t border-line pt-10">
            <h2 className="display-sm mb-6">Password</h2>
            <MemberPasswordForm />
          </section>
        </aside>
      </div>
    </div>
  );
}
