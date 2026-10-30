import { PlanForm, PlanRow } from "@/components/admin/membership-forms";
import { AdminHeader, Badge, Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";
import { z } from "zod";

export const metadata = { title: "Membership plans" };

export default async function PlansPage() {
  await requireAdminPage("members");
  const [plans, settings] = await Promise.all([
    prisma.membershipPlan.findMany({ orderBy: [{ sortOrder: "asc" }, { price: "asc" }], include: { _count: { select: { memberships: { where: { status: "ACTIVE" } } } } } }),
    getSettings(),
  ]);

  return (
    <>
      <AdminHeader title="Membership plans" description="Monthly and yearly plans shown on the membership page." />
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          {plans.length === 0 && <p className="rounded-site border border-dashed border-line p-10 text-center text-sm text-muted">No plans yet.</p>}
          {plans.map((plan) => {
            const features = z.array(z.string()).catch([]).parse(plan.features);
            return (
              <PlanRow
                key={plan.id + plan.updatedAt.toISOString()}
                plan={{ id: plan.id, name: plan.name, slug: plan.slug, description: plan.description ?? "", interval: plan.interval, price: plan.price.toString(), features: features.join("\n"), highlighted: plan.highlighted, isActive: plan.isActive, sortOrder: plan.sortOrder }}
                summary={
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-xl">{plan.name}</p>
                      {!plan.isActive && <Badge>Inactive</Badge>}
                      {plan.highlighted && <Badge tone="ink">Recommended</Badge>}
                    </div>
                    <p className="mt-1 text-sm">
                      {formatMoney(plan.price, settings.currency)} / {plan.interval === "YEAR" ? "year" : "month"}
                      <span className="text-muted"> · {plan._count.memberships} active member{plan._count.memberships === 1 ? "" : "s"}</span>
                    </p>
                    {features.length > 0 && <p className="mt-2 text-xs text-muted">{features.join(" · ")}</p>}
                  </div>
                }
              />
            );
          })}
        </div>
        <Card title="New plan">
          <PlanForm plan={{ name: "", slug: "", description: "", interval: "MONTH", price: "", features: "", highlighted: false, isActive: true, sortOrder: plans.length }} />
        </Card>
      </div>
    </>
  );
}
