import { PaymentSettingsForm } from "@/components/admin/settings-forms";
import { AdminHeader, Card } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings, stripeConfigured } from "@/lib/settings";
import { siteUrl } from "@/lib/utils";

export const metadata = { title: "Payments setup" };

export default async function PaymentSettingsPage() {
  await requireAdminPage("settings");
  const s = await getSettings();
  const ready = stripeConfigured();
  return (
    <>
      <AdminHeader title="Payments setup" description="How members pay for subscriptions. Book orders are always cash on delivery." />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <PaymentSettingsForm key={s.updatedAt.toISOString()} provider={s.payments.provider} instructions={s.payments.manualInstructions} stripeReady={ready} />
        <Card title="Stripe status">
          <p className="text-sm">{ready ? "✓ Stripe keys detected on the server." : "Stripe keys are not configured."}</p>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Secret keys live only in server environment variables and are never stored in the database or sent to the browser. In your Stripe dashboard, add a webhook endpoint pointing to:
          </p>
          <code className="mt-2 block break-all bg-canvas-alt p-2 text-xs">{siteUrl("/api/stripe/webhook")}</code>
          <p className="mt-3 text-xs text-muted">Events: checkout.session.completed, invoice.paid, customer.subscription.updated, customer.subscription.deleted.</p>
        </Card>
      </div>
    </>
  );
}
