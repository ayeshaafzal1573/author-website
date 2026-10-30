import { FooterSeoForm, GeneralSettingsForm } from "@/components/admin/settings-forms";
import { AdminHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/auth/admin";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdminPage("settings");
  const s = await getSettings();
  return (
    <>
      <AdminHeader title="Website settings" description="Identity, navigation, contact details, store, footer and SEO." />
      <div className="grid gap-10 xl:grid-cols-2">
        <GeneralSettingsForm
          key={`g-${s.updatedAt.toISOString()}`}
          values={{ siteName: s.siteName, tagline: s.tagline, logoUrl: s.logoUrl, faviconUrl: s.faviconUrl, contactEmail: s.contactEmail, contactPhone: s.contactPhone, address: s.address, showLocation: s.showLocation, currency: s.currency, shippingFee: s.shippingFee, navigation: s.navigation }}
        />
        <FooterSeoForm key={`f-${s.updatedAt.toISOString()}`} footer={s.footer} seo={s.seo} />
      </div>
    </>
  );
}
